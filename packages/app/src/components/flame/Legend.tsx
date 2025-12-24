/**
 * Legend Component
 * Phase 2.2: Status color legend with toggle visibility
 */

import { createSignal, For, Show } from "solid-js"
import type { FrameStatus } from "./types"
import { STATUS_COLORS, STATUS_LABELS, STATUS_OPACITY } from "./constants"

/**
 * Props for Legend component
 */
export interface LegendProps {
  /** Whether the legend is initially visible */
  initialVisible?: boolean
  /** Callback when legend visibility changes */
  onVisibilityChange?: (visible: boolean) => void
  /** Compact mode (horizontal layout) */
  compact?: boolean
}

/**
 * All frame statuses in display order
 */
const ALL_STATUSES: FrameStatus[] = [
  "planned",
  "in_progress",
  "completed",
  "failed",
  "blocked",
  "invalidated",
]

/**
 * Legend component - displays all frame statuses with their colors
 */
export function Legend(props: LegendProps) {
  const [visible, setVisible] = createSignal(props.initialVisible ?? true)

  function toggleVisibility() {
    const newVisible = !visible()
    setVisible(newVisible)
    props.onVisibilityChange?.(newVisible)
  }

  return (
    <div class="legend-container">
      {/* Legend Toggle Button */}
      <button
        type="button"
        onClick={toggleVisibility}
        class="legend-toggle flex items-center gap-1.5 text-11-medium text-text-weak hover:text-text-base transition-colors"
        aria-expanded={visible()}
        aria-controls="legend-content"
      >
        <svg
          width="10"
          height="10"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="transition-transform"
          classList={{ "rotate-90": visible() }}
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
        Legend
      </button>

      {/* Legend Content */}
      <Show when={visible()}>
        <div
          id="legend-content"
          class="legend-content mt-2"
          classList={{
            "flex flex-wrap gap-x-4 gap-y-1": props.compact,
            "grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3": !props.compact,
          }}
        >
          <For each={ALL_STATUSES}>
            {(status) => (
              <LegendItem status={status} />
            )}
          </For>
        </div>
      </Show>
    </div>
  )
}

/**
 * Props for LegendItem component
 */
interface LegendItemProps {
  status: FrameStatus
}

/**
 * LegendItem component - single status indicator
 */
function LegendItem(props: LegendItemProps) {
  const color = () => STATUS_COLORS[props.status]
  const label = () => STATUS_LABELS[props.status]
  const opacity = () => STATUS_OPACITY[props.status]
  const isPlanned = () => props.status === "planned"

  return (
    <div class="legend-item flex items-center gap-1.5">
      {/* Color swatch */}
      <div
        class="w-3 h-3 rounded flex-shrink-0"
        style={{
          "background-color": color(),
          opacity: opacity(),
          border: isPlanned() ? "1px dashed #6B7280" : "none",
        }}
        aria-hidden="true"
      />
      {/* Label */}
      <span class="text-11-regular text-text-weak whitespace-nowrap">
        {label()}
      </span>
    </div>
  )
}

/**
 * Compact inline legend for limited space
 */
export function InlineLegend() {
  return (
    <div class="inline-legend flex flex-wrap gap-x-3 gap-y-1">
      <For each={ALL_STATUSES}>
        {(status) => (
          <div class="flex items-center gap-1">
            <div
              class="w-2 h-2 rounded-sm"
              style={{
                "background-color": STATUS_COLORS[status],
                opacity: STATUS_OPACITY[status],
              }}
            />
            <span class="text-10-regular text-text-weak">
              {STATUS_LABELS[status]}
            </span>
          </div>
        )}
      </For>
    </div>
  )
}

export default Legend
