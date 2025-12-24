/**
 * FrameDetails Summary Component
 * Phase 2.3: Display compaction summary with collapsible view
 */

import { Show, createSignal } from "solid-js"

/**
 * Props for Summary component
 */
export interface SummaryProps {
  /** Compaction summary text */
  summary?: string
  /** Callback to generate summary (stub for Phase 2.4) */
  onGenerate?: () => void
}

/**
 * Threshold for showing "Show more" button
 */
const COLLAPSE_THRESHOLD = 200

/**
 * Summary component - displays compaction summary with collapse functionality
 */
export function Summary(props: SummaryProps) {
  const [expanded, setExpanded] = createSignal(false)

  const isLongSummary = () => (props.summary?.length ?? 0) > COLLAPSE_THRESHOLD

  const displayText = () => {
    if (!props.summary) return ""
    if (expanded() || !isLongSummary()) return props.summary
    return props.summary.substring(0, COLLAPSE_THRESHOLD) + "..."
  }

  return (
    <div class="frame-details-section p-4">
      {/* Section header */}
      <div class="flex items-center justify-between mb-2">
        <h4 class="text-12-medium text-text-base">Summary</h4>
        <Show when={!props.summary && props.onGenerate}>
          <button
            class="text-11-regular text-blue-500 hover:text-blue-600 hover:underline"
            onClick={props.onGenerate}
          >
            Generate
          </button>
        </Show>
      </div>

      {/* Empty state */}
      <Show when={!props.summary}>
        <div class="text-12-regular text-text-subtle italic py-2">
          No summary available
        </div>
      </Show>

      {/* Summary text */}
      <Show when={props.summary}>
        <div class="text-12-regular text-text-base whitespace-pre-wrap">
          {displayText()}
        </div>

        {/* Expand/collapse button */}
        <Show when={isLongSummary()}>
          <button
            class="mt-2 text-11-regular text-blue-500 hover:text-blue-600 hover:underline"
            onClick={() => setExpanded(!expanded())}
          >
            {expanded() ? "Show less" : "Show more"}
          </button>
        </Show>
      </Show>
    </div>
  )
}

export default Summary
