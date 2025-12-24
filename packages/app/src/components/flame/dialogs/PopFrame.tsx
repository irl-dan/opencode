/**
 * PopFrame Dialog
 * Phase 2.4: Dialog for completing/closing frames
 */

import { createSignal, onMount, onCleanup, Show, For } from "solid-js"
import { Portal } from "solid-js/web"
import type { FrameMetadata, FrameStatus } from "../types"
import { STATUS_COLORS, STATUS_LABELS } from "../constants"

export interface PopFrameProps {
  /** Whether dialog is visible */
  visible: boolean
  /** Frame to complete */
  frame: FrameMetadata | null
  /** Callback to close dialog */
  onClose: () => void
  /** Callback to complete frame */
  onComplete: (status: FrameStatus, summary?: string) => Promise<void>
}

const COMPLETION_STATUSES: FrameStatus[] = ["completed", "failed", "blocked"]

/**
 * PopFrame dialog component - for completing frames
 */
export function PopFrame(props: PopFrameProps) {
  const [status, setStatus] = createSignal<FrameStatus>("completed")
  const [summary, setSummary] = createSignal("")
  const [isLoading, setIsLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  let summaryRef: HTMLTextAreaElement | undefined

  // Handle escape key
  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      props.onClose()
    } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      handleSubmit()
    }
  }

  onMount(() => {
    document.addEventListener("keydown", handleKeyDown)
  })

  onCleanup(() => {
    document.removeEventListener("keydown", handleKeyDown)
  })

  // Reset state when dialog opens
  function resetState() {
    setStatus("completed")
    setSummary("")
    setError(null)
    setIsLoading(false)
  }

  async function handleSubmit() {
    setIsLoading(true)
    setError(null)

    try {
      const summaryText = summary().trim() || undefined
      await props.onComplete(status(), summaryText)
      resetState()
      props.onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete frame")
    } finally {
      setIsLoading(false)
    }
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      props.onClose()
    }
  }

  return (
    <Show when={props.visible && props.frame}>
      <Portal>
        <div
          class="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]"
          onClick={handleBackdropClick}
        >
          <div
            class="bg-background-surface border border-border-base rounded-lg shadow-xl w-full max-w-md mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div class="px-4 py-3 border-b border-border-weak-base">
              <h2 class="text-14-semibold text-text-strong">Complete Frame</h2>
              <p class="text-12-regular text-text-subtle mt-1 line-clamp-2">
                {props.frame!.goal}
              </p>
            </div>

            {/* Body */}
            <div class="p-4 space-y-4">
              {/* Status selection */}
              <div>
                <label class="block text-12-medium text-text-base mb-2">
                  Completion Status
                </label>
                <div class="flex gap-2">
                  <For each={COMPLETION_STATUSES}>
                    {(statusOption) => (
                      <button
                        class="flex-1 px-3 py-2 rounded-md border text-12-medium transition-all"
                        classList={{
                          "border-accent-base bg-accent-base/10 text-accent-base":
                            status() === statusOption,
                          "border-border-base text-text-base hover:border-border-strong":
                            status() !== statusOption,
                        }}
                        onClick={() => setStatus(statusOption)}
                        disabled={isLoading()}
                      >
                        <span
                          class="inline-block w-2 h-2 rounded-full mr-1.5"
                          style={{ "background-color": STATUS_COLORS[statusOption] }}
                        />
                        {STATUS_LABELS[statusOption]}
                      </button>
                    )}
                  </For>
                </div>
              </div>

              {/* Summary input */}
              <div>
                <label class="block text-12-medium text-text-base mb-1.5">
                  Summary <span class="text-text-subtle">(optional)</span>
                </label>
                <textarea
                  ref={summaryRef}
                  class="w-full px-3 py-2 bg-background-base border border-border-base rounded-md text-13-regular text-text-strong placeholder-text-subtle focus:outline-none focus:ring-2 focus:ring-accent-base resize-none"
                  placeholder="Brief summary of what was accomplished..."
                  rows={3}
                  value={summary()}
                  onInput={(e) => setSummary(e.currentTarget.value)}
                  disabled={isLoading()}
                />
                <p class="text-11-regular text-text-subtle mt-1">
                  If not provided, a summary will be auto-generated from the session.
                </p>
              </div>

              {/* Error message */}
              <Show when={error()}>
                <div class="px-3 py-2 bg-red-500/10 border border-red-500/30 rounded text-12-regular text-red-500">
                  {error()}
                </div>
              </Show>
            </div>

            {/* Footer */}
            <div class="px-4 py-3 border-t border-border-weak-base flex justify-end gap-2">
              <button
                class="px-3 py-1.5 text-12-medium text-text-base hover:bg-background-hover rounded transition-colors"
                onClick={props.onClose}
                disabled={isLoading()}
              >
                Cancel
              </button>
              <button
                class="px-3 py-1.5 text-12-medium text-white rounded transition-colors disabled:opacity-50"
                style={{
                  "background-color": STATUS_COLORS[status()],
                }}
                onClick={handleSubmit}
                disabled={isLoading()}
              >
                {isLoading() ? "Completing..." : `Mark as ${STATUS_LABELS[status()]}`}
              </button>
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  )
}

export default PopFrame
