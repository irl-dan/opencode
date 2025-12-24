/**
 * Tooltip Component
 * Phase 2.3: Hover tooltip for frame information display
 */

import { Show, createSignal, onCleanup, type JSX } from "solid-js"
import { Portal } from "solid-js/web"
import type { FrameMetadata, FrameStatus } from "./types"
import { STATUS_COLORS, STATUS_LABELS } from "./constants"

/**
 * Tooltip content structure
 */
export interface TooltipContent {
  goal: string
  status: FrameStatus
  duration: string
  artifactCount: number
  decisionCount: number
  compactionSummary?: string
  invalidationReason?: string
}

/**
 * Props for Tooltip component
 */
export interface TooltipProps {
  /** Frame metadata to display */
  frame: FrameMetadata | null
  /** Mouse position for tooltip placement */
  position: { x: number; y: number }
  /** Whether tooltip is visible */
  visible: boolean
}

/**
 * Format duration from timestamps
 */
function formatDuration(createdAt: number, updatedAt: number): string {
  const durationMs = updatedAt - createdAt
  const seconds = Math.floor(durationMs / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) {
    return `${days}d ${hours % 24}h`
  }
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`
  }
  return `${seconds}s`
}

/**
 * Format date for display
 */
function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString()
}

/**
 * Status badge component
 */
function StatusBadge(props: { status: FrameStatus }) {
  return (
    <span
      class="inline-flex items-center px-2 py-0.5 rounded text-11-medium"
      style={{
        "background-color": STATUS_COLORS[props.status],
        color: props.status === "invalidated" ? "#4B5563" : "#FFFFFF",
        opacity: props.status === "invalidated" ? 0.7 : 1,
      }}
    >
      {STATUS_LABELS[props.status]}
    </span>
  )
}

/**
 * Tooltip component - displays frame information on hover
 */
export function Tooltip(props: TooltipProps) {
  // Calculate tooltip position with viewport bounds checking
  const tooltipStyle = (): JSX.CSSProperties => {
    const padding = 16
    const tooltipWidth = 280
    const tooltipMaxHeight = 300

    let x = props.position.x + padding
    let y = props.position.y + padding

    // Check right edge
    if (x + tooltipWidth > window.innerWidth) {
      x = props.position.x - tooltipWidth - padding
    }

    // Check bottom edge
    if (y + tooltipMaxHeight > window.innerHeight) {
      y = window.innerHeight - tooltipMaxHeight - padding
    }

    // Ensure not off left or top
    x = Math.max(padding, x)
    y = Math.max(padding, y)

    return {
      position: "fixed",
      left: `${x}px`,
      top: `${y}px`,
      "z-index": "9999",
      "max-width": `${tooltipWidth}px`,
      "max-height": `${tooltipMaxHeight}px`,
      "pointer-events": "none",
    }
  }

  return (
    <Show when={props.visible && props.frame}>
      <Portal>
        <div
          class="flame-tooltip bg-background-surface border border-border-base rounded-lg shadow-lg p-3 animate-fadeIn overflow-hidden"
          style={tooltipStyle()}
        >
          {/* Goal */}
          <div class="mb-2">
            <div class="text-12-regular text-text-weak mb-1">Goal</div>
            <div class="text-13-medium text-text-strong line-clamp-3">
              {props.frame!.goal}
            </div>
          </div>

          {/* Status */}
          <div class="mb-2 flex items-center gap-2">
            <span class="text-12-regular text-text-weak">Status:</span>
            <StatusBadge status={props.frame!.status} />
          </div>

          {/* Duration */}
          <div class="mb-2 flex items-center gap-2">
            <span class="text-12-regular text-text-weak">Duration:</span>
            <span class="text-12-medium text-text-base">
              {formatDuration(props.frame!.createdAt, props.frame!.updatedAt)}
            </span>
          </div>

          {/* Counts */}
          <div class="flex gap-4 mb-2">
            <div class="flex items-center gap-1">
              <span class="text-12-regular text-text-weak">Artifacts:</span>
              <span class="text-12-medium text-text-base">
                {props.frame!.artifacts.length}
              </span>
            </div>
            <div class="flex items-center gap-1">
              <span class="text-12-regular text-text-weak">Decisions:</span>
              <span class="text-12-medium text-text-base">
                {props.frame!.decisions.length}
              </span>
            </div>
          </div>

          {/* Timestamps */}
          <div class="text-11-regular text-text-subtle">
            Created: {formatDate(props.frame!.createdAt)}
          </div>

          {/* Compaction Summary */}
          <Show when={props.frame!.compactionSummary}>
            <div class="mt-2 pt-2 border-t border-border-weak-base">
              <div class="text-11-regular text-text-weak mb-1">Summary</div>
              <div class="text-11-regular text-text-base line-clamp-2">
                {props.frame!.compactionSummary}
              </div>
            </div>
          </Show>

          {/* Invalidation Reason */}
          <Show when={props.frame!.invalidationReason}>
            <div class="mt-2 pt-2 border-t border-border-weak-base">
              <div class="text-11-regular text-red-500 mb-1">Invalidation Reason</div>
              <div class="text-11-regular text-text-base line-clamp-2">
                {props.frame!.invalidationReason}
              </div>
            </div>
          </Show>
        </div>
      </Portal>
    </Show>
  )
}

/**
 * Hook for managing tooltip state
 */
export function useTooltip() {
  const [frame, setFrame] = createSignal<FrameMetadata | null>(null)
  const [position, setPosition] = createSignal({ x: 0, y: 0 })
  const [visible, setVisible] = createSignal(false)

  let hideTimeout: ReturnType<typeof setTimeout> | null = null
  let showTimeout: ReturnType<typeof setTimeout> | null = null

  function show(frameData: FrameMetadata, x: number, y: number) {
    // Clear any pending hide
    if (hideTimeout) {
      clearTimeout(hideTimeout)
      hideTimeout = null
    }

    // Delay showing to prevent flicker
    if (showTimeout) {
      clearTimeout(showTimeout)
    }

    showTimeout = setTimeout(() => {
      setFrame(frameData)
      setPosition({ x, y })
      setVisible(true)
      showTimeout = null
    }, 200)
  }

  function hide() {
    // Clear pending show
    if (showTimeout) {
      clearTimeout(showTimeout)
      showTimeout = null
    }

    // Delay hide for smoother UX
    hideTimeout = setTimeout(() => {
      setVisible(false)
      hideTimeout = null
    }, 100)
  }

  function updatePosition(x: number, y: number) {
    setPosition({ x, y })
  }

  function hideImmediately() {
    if (hideTimeout) {
      clearTimeout(hideTimeout)
      hideTimeout = null
    }
    if (showTimeout) {
      clearTimeout(showTimeout)
      showTimeout = null
    }
    setVisible(false)
  }

  // Cleanup timeouts
  onCleanup(() => {
    if (hideTimeout) clearTimeout(hideTimeout)
    if (showTimeout) clearTimeout(showTimeout)
  })

  return {
    frame,
    position,
    visible,
    show,
    hide,
    updatePosition,
    hideImmediately,
  }
}

export default Tooltip
