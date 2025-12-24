/**
 * ContextMenu Component
 * Phase 2.3: Right-click context menu for frame operations
 */

import { Show, For, createSignal, onMount, onCleanup } from "solid-js"
import { Portal } from "solid-js/web"
import type { FrameMetadata, FrameStatus } from "./types"
import { STATUS_LABELS } from "./constants"

/**
 * Context menu item definition
 */
export interface ContextMenuItem {
  id: string
  label: string
  icon?: string
  shortcut?: string
  disabled?: boolean
  danger?: boolean
  separator?: boolean
  onClick?: () => void
}

/**
 * Props for ContextMenu component
 */
export interface ContextMenuProps {
  /** Frame to show menu for */
  frame: FrameMetadata | null
  /** Menu position */
  position: { x: number; y: number }
  /** Whether menu is visible */
  visible: boolean
  /** Callback to close menu */
  onClose: () => void
  /** Callback for push child frame */
  onPushChild?: (frameId: string) => void
  /** Callback for plan child frame */
  onPlanChild?: (frameId: string) => void
  /** Callback for edit goal */
  onEditGoal?: (frameId: string) => void
  /** Callback for add artifact */
  onAddArtifact?: (frameId: string) => void
  /** Callback for add decision */
  onAddDecision?: (frameId: string) => void
  /** Callback for complete frame */
  onComplete?: (frameId: string) => void
  /** Callback for invalidate frame */
  onInvalidate?: (frameId: string) => void
  /** Callback for copy frame ID */
  onCopyId?: (frameId: string) => void
  /** Callback for view session */
  onViewSession?: (frameId: string) => void
}

/**
 * Get menu items based on frame status
 */
function getMenuItems(
  frame: FrameMetadata,
  callbacks: {
    onPushChild?: (frameId: string) => void
    onPlanChild?: (frameId: string) => void
    onEditGoal?: (frameId: string) => void
    onAddArtifact?: (frameId: string) => void
    onAddDecision?: (frameId: string) => void
    onComplete?: (frameId: string) => void
    onInvalidate?: (frameId: string) => void
    onCopyId?: (frameId: string) => void
    onViewSession?: (frameId: string) => void
  }
): ContextMenuItem[] {
  const frameId = frame.sessionID
  const isActive = frame.status === "in_progress"
  const isPlanned = frame.status === "planned"
  const isCompleted = frame.status === "completed"
  const isFailed = frame.status === "failed"
  const isBlocked = frame.status === "blocked"
  const isInvalidated = frame.status === "invalidated"

  const items: ContextMenuItem[] = []

  // Push/Plan children (available for active frames)
  if (isActive) {
    items.push({
      id: "push-child",
      label: "Push Child Frame",
      shortcut: "Cmd+Enter",
      onClick: () => callbacks.onPushChild?.(frameId),
    })
    items.push({
      id: "plan-child",
      label: "Plan Child Frame",
      onClick: () => callbacks.onPlanChild?.(frameId),
    })
    items.push({ id: "sep-1", label: "", separator: true })
  }

  // Activate planned frame
  if (isPlanned) {
    items.push({
      id: "activate",
      label: "Activate Frame",
      onClick: () => callbacks.onPushChild?.(frameId), // Will actually call activate in Phase 2.4
    })
    items.push({ id: "sep-1", label: "", separator: true })
  }

  // Edit goal
  items.push({
    id: "edit-goal",
    label: "Edit Goal",
    disabled: isInvalidated,
    onClick: () => callbacks.onEditGoal?.(frameId),
  })

  // Add artifact/decision
  items.push({
    id: "add-artifact",
    label: "Add Artifact",
    disabled: isInvalidated,
    onClick: () => callbacks.onAddArtifact?.(frameId),
  })
  items.push({
    id: "add-decision",
    label: "Add Decision",
    disabled: isInvalidated,
    onClick: () => callbacks.onAddDecision?.(frameId),
  })

  items.push({ id: "sep-2", label: "", separator: true })

  // Complete/Pop frame (for active frames)
  if (isActive) {
    items.push({
      id: "complete",
      label: "Complete Frame",
      shortcut: "Cmd+Backspace",
      onClick: () => callbacks.onComplete?.(frameId),
    })
  }

  // Invalidate (not for already invalidated)
  if (!isInvalidated) {
    items.push({
      id: "invalidate",
      label: "Invalidate Frame",
      danger: true,
      onClick: () => callbacks.onInvalidate?.(frameId),
    })
  }

  items.push({ id: "sep-3", label: "", separator: true })

  // Copy ID and View Session
  items.push({
    id: "copy-id",
    label: "Copy Frame ID",
    onClick: () => {
      navigator.clipboard.writeText(frameId)
      callbacks.onCopyId?.(frameId)
    },
  })
  items.push({
    id: "view-session",
    label: "View Session",
    onClick: () => callbacks.onViewSession?.(frameId),
  })

  return items
}

/**
 * Menu item component
 */
function MenuItem(props: {
  item: ContextMenuItem
  onSelect: () => void
}) {
  if (props.item.separator) {
    return <div class="h-px my-1 bg-border-weak-base" />
  }

  return (
    <button
      class="context-menu-item w-full flex items-center justify-between px-3 py-1.5 text-left rounded"
      classList={{
        "text-text-base": !props.item.disabled && !props.item.danger,
        "text-red-500": props.item.danger && !props.item.disabled,
        "text-text-subtle cursor-not-allowed": props.item.disabled,
      }}
      disabled={props.item.disabled}
      onClick={() => {
        if (!props.item.disabled) {
          props.item.onClick?.()
          props.onSelect()
        }
      }}
    >
      <span class="text-12-regular">{props.item.label}</span>
      <Show when={props.item.shortcut}>
        <span class="text-11-regular text-text-subtle ml-4">
          {props.item.shortcut}
        </span>
      </Show>
    </button>
  )
}

/**
 * ContextMenu component - right-click menu for frame operations
 */
export function ContextMenu(props: ContextMenuProps) {
  let menuRef: HTMLDivElement | undefined

  // Handle click outside to close
  function handleClickOutside(e: MouseEvent) {
    if (menuRef && !menuRef.contains(e.target as Node)) {
      props.onClose()
    }
  }

  // Handle escape to close
  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      props.onClose()
    }
  }

  // Add/remove event listeners
  onMount(() => {
    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
  })

  onCleanup(() => {
    document.removeEventListener("mousedown", handleClickOutside)
    document.removeEventListener("keydown", handleKeyDown)
  })

  // Calculate menu position with viewport bounds
  const menuStyle = () => {
    const padding = 8
    const menuWidth = 220
    const menuMaxHeight = 400

    let x = props.position.x
    let y = props.position.y

    // Check right edge
    if (x + menuWidth > window.innerWidth - padding) {
      x = window.innerWidth - menuWidth - padding
    }

    // Check bottom edge
    if (y + menuMaxHeight > window.innerHeight - padding) {
      y = window.innerHeight - menuMaxHeight - padding
    }

    // Ensure not off left or top
    x = Math.max(padding, x)
    y = Math.max(padding, y)

    return {
      position: "fixed" as const,
      left: `${x}px`,
      top: `${y}px`,
      "z-index": "9999",
      width: `${menuWidth}px`,
      "max-height": `${menuMaxHeight}px`,
    }
  }

  return (
    <Show when={props.visible && props.frame}>
      <Portal>
        <div
          ref={menuRef}
          class="context-menu bg-background-surface border border-border-base rounded-lg shadow-lg py-1 overflow-hidden"
          style={menuStyle()}
        >
          {/* Frame info header */}
          <div class="px-3 py-2 border-b border-border-weak-base">
            <div class="text-11-regular text-text-weak mb-1">
              {STATUS_LABELS[props.frame!.status]}
            </div>
            <div class="text-12-medium text-text-strong truncate">
              {props.frame!.goal}
            </div>
          </div>

          {/* Menu items */}
          <div class="p-1">
            <For
              each={getMenuItems(props.frame!, {
                onPushChild: props.onPushChild,
                onPlanChild: props.onPlanChild,
                onEditGoal: props.onEditGoal,
                onAddArtifact: props.onAddArtifact,
                onAddDecision: props.onAddDecision,
                onComplete: props.onComplete,
                onInvalidate: props.onInvalidate,
                onCopyId: props.onCopyId,
                onViewSession: props.onViewSession,
              })}
            >
              {(item) => (
                <MenuItem item={item} onSelect={props.onClose} />
              )}
            </For>
          </div>
        </div>
      </Portal>
    </Show>
  )
}

/**
 * Hook for managing context menu state
 */
export function useContextMenu() {
  const [frame, setFrame] = createSignal<FrameMetadata | null>(null)
  const [position, setPosition] = createSignal({ x: 0, y: 0 })
  const [visible, setVisible] = createSignal(false)

  function show(frameData: FrameMetadata, x: number, y: number) {
    setFrame(frameData)
    setPosition({ x, y })
    setVisible(true)
  }

  function hide() {
    setVisible(false)
  }

  // Listen for custom context menu event
  onMount(() => {
    function handleContextMenuEvent(e: CustomEvent<{ frameId: string; x: number; y: number }>) {
      // This will be connected to the frame data from context
      // For now, just update position - frame will be set from provider
      setPosition({ x: e.detail.x, y: e.detail.y })
      setVisible(true)
    }

    document.addEventListener("flame:contextmenu", handleContextMenuEvent as EventListener)

    onCleanup(() => {
      document.removeEventListener("flame:contextmenu", handleContextMenuEvent as EventListener)
    })
  })

  return {
    frame,
    setFrame,
    position,
    visible,
    show,
    hide,
  }
}

export default ContextMenu
