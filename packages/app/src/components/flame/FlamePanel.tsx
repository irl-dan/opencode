/**
 * Flame Panel
 * Phase 2.3: Main panel container for flame graph visualization with details panel
 */

import { Show, createMemo, createEffect, createSignal } from "solid-js"
import { useFlame } from "./FlameProvider"
import { FlameGraph } from "./FlameGraph"
import { Legend } from "./Legend"
import { FrameDetails } from "./FrameDetails"
import { ContextMenu, useContextMenu } from "./ContextMenu"
import { useKeyboard } from "./hooks/useKeyboard"
import { PushFrame } from "./dialogs/PushFrame"
import { PopFrame } from "./dialogs/PopFrame"
import { PlanChildren } from "./dialogs/PlanChildren"
import { InvalidateFrame } from "./dialogs/InvalidateFrame"
import type { FrameMetadata, FrameStatus } from "./types"
import "./styles.css"

/**
 * FlamePanel component - the main container for the flame graph UI
 */
export function FlamePanel() {
  const flame = useFlame()
  const contextMenu = useContextMenu()

  const frameCount = createMemo(() => Object.keys(flame.state.frames).length)
  const hasFrames = createMemo(() => frameCount() > 0)

  // Dialog state signals
  const [pushDialogOpen, setPushDialogOpen] = createSignal(false)
  const [popDialogOpen, setPopDialogOpen] = createSignal(false)
  const [planChildrenDialogOpen, setPlanChildrenDialogOpen] = createSignal(false)
  const [invalidateDialogOpen, setInvalidateDialogOpen] = createSignal(false)
  const [dialogTargetFrame, setDialogTargetFrame] = createSignal<FrameMetadata | null>(null)

  // Helper to open dialog with target frame
  function openDialogForFrame(
    frame: FrameMetadata | null | undefined,
    openDialog: (open: boolean) => void
  ) {
    if (frame) {
      setDialogTargetFrame(frame)
      openDialog(true)
    }
  }

  // Initialize keyboard navigation
  useKeyboard({
    actions: flame.actions,
    panelVisible: () => true, // Panel is visible when this component is rendered
    onTogglePanel: () => {
      // Will be handled by layout context
    },
    onPushFrame: () => {
      const frame = flame.selectedFrame() || flame.activeFrame()
      openDialogForFrame(frame, setPushDialogOpen)
    },
    onPopFrame: () => {
      const frame = flame.activeFrame()
      openDialogForFrame(frame, setPopDialogOpen)
    },
  })

  // Update context menu frame when selection changes
  createEffect(() => {
    const selectedFrame = flame.selectedFrame()
    if (selectedFrame) {
      contextMenu.setFrame(selectedFrame)
    }
  })

  // Dialog handlers
  function handleEditGoal(frameId: string) {
    // EditGoal is an inline component, not a dialog
    // It's handled directly in FrameDetails component
    const frame = flame.state.frames[frameId]
    if (frame) {
      // For now, we just select the frame - the inline editing is in FrameDetails
      flame.actions.selectFrame(frameId)
    }
  }

  function handleAddArtifact(frameId: string) {
    // TODO: Implement artifact dialog when available
    console.log("Add artifact requested for frame:", frameId)
  }

  function handleAddDecision(frameId: string) {
    // TODO: Implement decision dialog when available
    console.log("Add decision requested for frame:", frameId)
  }

  function handleGenerateSummary(frameId: string) {
    // TODO: Implement summary generation when available
    console.log("Generate summary requested for frame:", frameId)
  }

  function handlePushChild(frameId: string) {
    const frame = flame.state.frames[frameId]
    openDialogForFrame(frame, setPushDialogOpen)
  }

  function handlePlanChild(frameId: string) {
    const frame = flame.state.frames[frameId]
    openDialogForFrame(frame, setPlanChildrenDialogOpen)
  }

  function handleComplete(frameId: string) {
    const frame = flame.state.frames[frameId]
    openDialogForFrame(frame, setPopDialogOpen)
  }

  function handleInvalidate(frameId: string) {
    const frame = flame.state.frames[frameId]
    openDialogForFrame(frame, setInvalidateDialogOpen)
  }

  function handleViewSession(frameId: string) {
    flame.actions.navigateToFrame(frameId)
  }

  // Dialog close helpers
  function closeAllDialogs() {
    setPushDialogOpen(false)
    setPopDialogOpen(false)
    setPlanChildrenDialogOpen(false)
    setInvalidateDialogOpen(false)
    setDialogTargetFrame(null)
  }

  // Dialog action handlers
  async function handlePushFrameCreate(goal: string, startImmediately: boolean) {
    const parentFrame = dialogTargetFrame()
    if (!parentFrame) return

    if (startImmediately) {
      await flame.actions.pushFrame(goal, parentFrame.sessionID)
    } else {
      await flame.actions.planFrame(goal, parentFrame.sessionID)
    }
  }

  async function handlePopFrameComplete(status: FrameStatus, summary?: string) {
    await flame.actions.popFrame(status, summary)
  }

  async function handlePlanChildrenCreate(goals: string[]) {
    const parentFrame = dialogTargetFrame()
    if (!parentFrame) return

    await flame.actions.planChildren(parentFrame.sessionID, goals)
  }

  async function handleInvalidateFrame(reason: string) {
    const frame = dialogTargetFrame()
    if (!frame) return

    await flame.actions.invalidateFrame(frame.sessionID, reason)
  }

  return (
    <div class="flex h-full bg-background-base">
      {/* Main panel area */}
      <div class="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div class="flex items-center justify-between px-4 py-3 border-b border-border-weak-base">
          <div class="flex items-center gap-2">
            <h2 class="text-14-medium text-text-base">Flame Graph</h2>
            <Show when={hasFrames()}>
              <span class="text-12-regular text-text-weak">
                ({frameCount()} frames)
              </span>
            </Show>
          </div>

          {/* Connection status indicator */}
          <div class="flex items-center gap-2">
            <div
              class="w-2 h-2 rounded-full"
              classList={{
                "bg-green-500": flame.connectionStatus() === "connected",
                "bg-yellow-500 animate-pulse":
                  flame.connectionStatus() === "reconnecting",
                "bg-red-500": flame.connectionStatus() === "disconnected",
              }}
              title={`Connection: ${flame.connectionStatus()}`}
            />
          </div>
        </div>

        {/* Content area */}
        <div class="flex-1 min-h-0 overflow-hidden">
        {/* Loading state */}
        <Show when={flame.loading() && !hasFrames()}>
          <div class="flex items-center justify-center h-full">
            <div class="flex flex-col items-center gap-3">
              <div class="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span class="text-12-regular text-text-weak">
                Loading flame graph...
              </span>
            </div>
          </div>
        </Show>

        {/* Error state */}
        <Show when={flame.error() && !flame.loading()}>
          <div class="flex items-center justify-center h-full p-4">
            <div class="flex flex-col items-center gap-3 text-center">
              <div class="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <span class="text-red-500 text-20-medium">!</span>
              </div>
              <div class="text-14-medium text-text-base">
                Failed to load flame graph
              </div>
              <div class="text-12-regular text-text-weak max-w-xs">
                {flame.error()?.message || "Unknown error"}
              </div>
              <button
                class="px-3 py-1.5 text-12-medium bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                onClick={() => flame.actions.refresh()}
              >
                Retry
              </button>
            </div>
          </div>
        </Show>

        {/* Empty state */}
        <Show when={!flame.loading() && !flame.error() && !hasFrames()}>
          <div class="flex items-center justify-center h-full p-4">
            <div class="flex flex-col items-center gap-3 text-center">
              <div class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                <span class="text-gray-400 text-20-medium">~</span>
              </div>
              <div class="text-14-medium text-text-base">No frames yet</div>
              <div class="text-12-regular text-text-weak max-w-xs">
                Use <code class="px-1 py-0.5 bg-gray-100 rounded">flame_push</code> to
                create your first frame
              </div>
            </div>
          </div>
        </Show>

        {/* Flame graph visualization */}
        <Show when={!flame.loading() && !flame.error() && hasFrames()}>
          <FlameGraph />
        </Show>
        </div>

        {/* Footer with legend */}
        <Show when={hasFrames()}>
          <div class="px-4 py-2 border-t border-border-weak-base">
            <Legend compact />
          </div>
        </Show>
      </div>

      {/* Frame Details Panel - slides in from right when frame is selected */}
      <Show when={flame.selectedFrame()}>
        <div class="w-80 border-l border-border-weak-base shrink-0">
          <FrameDetails
            frame={flame.selectedFrame()}
            onClose={() => flame.actions.selectFrame(null)}
            onEditGoal={handleEditGoal}
            onAddArtifact={handleAddArtifact}
            onAddDecision={handleAddDecision}
            onGenerateSummary={handleGenerateSummary}
          />
        </div>
      </Show>

      {/* Context Menu */}
      <ContextMenu
        frame={contextMenu.frame()}
        position={contextMenu.position()}
        visible={contextMenu.visible()}
        onClose={contextMenu.hide}
        onPushChild={handlePushChild}
        onPlanChild={handlePlanChild}
        onEditGoal={handleEditGoal}
        onAddArtifact={handleAddArtifact}
        onAddDecision={handleAddDecision}
        onComplete={handleComplete}
        onInvalidate={handleInvalidate}
        onViewSession={handleViewSession}
      />

      {/* Dialog Components */}
      <PushFrame
        visible={pushDialogOpen()}
        parentFrame={dialogTargetFrame()}
        onClose={() => {
          setPushDialogOpen(false)
          setDialogTargetFrame(null)
        }}
        onCreate={handlePushFrameCreate}
      />

      <PopFrame
        visible={popDialogOpen()}
        frame={dialogTargetFrame()}
        onClose={() => {
          setPopDialogOpen(false)
          setDialogTargetFrame(null)
        }}
        onComplete={handlePopFrameComplete}
      />

      <PlanChildren
        visible={planChildrenDialogOpen()}
        parentFrame={dialogTargetFrame()}
        onClose={() => {
          setPlanChildrenDialogOpen(false)
          setDialogTargetFrame(null)
        }}
        onCreate={handlePlanChildrenCreate}
      />

      <InvalidateFrame
        visible={invalidateDialogOpen()}
        frame={dialogTargetFrame()}
        allFrames={flame.state.frames}
        onClose={() => {
          setInvalidateDialogOpen(false)
          setDialogTargetFrame(null)
        }}
        onInvalidate={handleInvalidateFrame}
      />
    </div>
  )
}

export default FlamePanel
