/**
 * FrameDetails Decisions Component
 * Phase 2.3: Display and manage frame decisions
 */

import { Show, For } from "solid-js"

/**
 * Props for Decisions component
 */
export interface DecisionsProps {
  /** List of decision descriptions */
  decisions: string[]
  /** Callback to add a decision (stub for Phase 2.4) */
  onAdd?: () => void
  /** Callback to remove a decision (stub for Phase 2.4) */
  onRemove?: (decision: string, index: number) => void
}

/**
 * Decision icon bullet point
 */
function DecisionIcon() {
  return (
    <svg
      class="w-3 h-3 text-blue-500 shrink-0 mt-0.5"
      viewBox="0 0 12 12"
      fill="currentColor"
    >
      <circle cx="6" cy="6" r="3" />
    </svg>
  )
}

/**
 * Decisions component - displays list of frame decisions
 */
export function Decisions(props: DecisionsProps) {
  return (
    <div class="frame-details-section p-4">
      {/* Section header */}
      <div class="flex items-center justify-between mb-2">
        <h4 class="text-12-medium text-text-base flex items-center gap-2">
          Decisions
          <span class="text-11-regular text-text-weak">
            ({props.decisions.length})
          </span>
        </h4>
        <Show when={props.onAdd}>
          <button
            class="text-11-regular text-blue-500 hover:text-blue-600 hover:underline"
            onClick={props.onAdd}
          >
            + Add
          </button>
        </Show>
      </div>

      {/* Empty state */}
      <Show when={props.decisions.length === 0}>
        <div class="text-12-regular text-text-subtle italic py-2">
          No decisions recorded
        </div>
      </Show>

      {/* Decision list */}
      <Show when={props.decisions.length > 0}>
        <ul class="space-y-2">
          <For each={props.decisions}>
            {(decision, index) => (
              <li class="flex items-start justify-between group py-1 px-2 -mx-2 rounded hover:bg-background-hover">
                <div class="flex items-start gap-2 min-w-0">
                  <DecisionIcon />
                  <span class="text-12-regular text-text-base">
                    {decision}
                  </span>
                </div>
                {/* Remove button */}
                <Show when={props.onRemove}>
                  <button
                    class="opacity-0 group-hover:opacity-100 p-1 text-text-weak hover:text-red-500 transition-opacity shrink-0"
                    onClick={() => props.onRemove?.(decision, index())}
                    title="Remove decision"
                    aria-label={`Remove decision ${index() + 1}`}
                  >
                    <svg
                      class="w-3 h-3"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M2 2l8 8M10 2l-8 8" />
                    </svg>
                  </button>
                </Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </div>
  )
}

export default Decisions
