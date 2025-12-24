/**
 * FrameDetails Header Component
 * Phase 2.3: Panel header with close button and frame info
 */

import { Show } from "solid-js"
import type { FrameMetadata, FrameStatus } from "../types"
import { STATUS_COLORS, STATUS_LABELS } from "../constants"

/**
 * Props for Header component
 */
export interface HeaderProps {
  /** Frame to display */
  frame: FrameMetadata
  /** Callback to close the panel */
  onClose: () => void
  /** Callback to edit goal (stub for Phase 2.4) */
  onEditGoal?: () => void
}

/**
 * Status badge with color coding
 */
function StatusBadge(props: { status: FrameStatus }) {
  return (
    <span
      class="inline-flex items-center px-2 py-1 rounded text-12-medium"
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
 * Format date for display
 */
function formatDate(timestamp: number): string {
  const date = new Date(timestamp)
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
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
    return `${days}d ${hours % 24}h ${minutes % 60}m`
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
 * Header component - displays frame header with controls
 */
export function Header(props: HeaderProps) {
  return (
    <div class="frame-details-section p-4">
      {/* Title row with close button */}
      <div class="flex items-start justify-between mb-3">
        <h3 class="text-14-medium text-text-strong">Frame Details</h3>
        <button
          class="p-1 text-text-weak hover:text-text-base hover:bg-background-hover rounded transition-colors"
          onClick={props.onClose}
          title="Close panel"
          aria-label="Close panel"
        >
          <svg
            class="w-4 h-4"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>

      {/* Goal with edit button */}
      <div class="mb-3">
        <div class="flex items-center justify-between mb-1">
          <span class="text-11-regular text-text-weak">Goal</span>
          <Show when={props.onEditGoal}>
            <button
              class="text-11-regular text-blue-500 hover:text-blue-600 hover:underline"
              onClick={props.onEditGoal}
            >
              Edit
            </button>
          </Show>
        </div>
        <div class="text-13-regular text-text-base">
          {props.frame.goal}
        </div>
      </div>

      {/* Status */}
      <div class="flex items-center gap-2 mb-3">
        <span class="text-11-regular text-text-weak">Status:</span>
        <StatusBadge status={props.frame.status} />
      </div>

      {/* Timestamps */}
      <div class="grid grid-cols-2 gap-2 text-11-regular">
        <div>
          <span class="text-text-weak">Created: </span>
          <span class="text-text-base">{formatDate(props.frame.createdAt)}</span>
        </div>
        <div>
          <span class="text-text-weak">Updated: </span>
          <span class="text-text-base">{formatDate(props.frame.updatedAt)}</span>
        </div>
      </div>

      {/* Duration */}
      <div class="mt-2 text-11-regular">
        <span class="text-text-weak">Duration: </span>
        <span class="text-text-base">
          {formatDuration(props.frame.createdAt, props.frame.updatedAt)}
        </span>
      </div>

      {/* Session ID (truncated) */}
      <div class="mt-2 text-11-regular">
        <span class="text-text-weak">Session: </span>
        <code class="text-text-subtle font-mono bg-background-hover px-1 rounded">
          {props.frame.sessionID.substring(0, 12)}...
        </code>
      </div>
    </div>
  )
}

export default Header
