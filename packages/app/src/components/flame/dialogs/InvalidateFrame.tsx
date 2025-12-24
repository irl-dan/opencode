/**
 * InvalidateFrame Dialog
 * Phase 2.4: Dialog for invalidating frames with cascade warning
 */

import { createSignal, onMount, onCleanup, Show, createMemo } from "solid-js"
import { Portal } from "solid-js/web"
import type { FrameMetadata } from "../types"
import { getDescendants } from "../utils/tree"

export interface InvalidateFrameProps {
  /** Whether dialog is visible */
  visible: boolean
  /** Frame to invalidate */
  frame: FrameMetadata | null
  /** All frames (for computing descendants) */
  allFrames: Record<string, FrameMetadata>
  /** Callback to close dialog */
  onClose: () => void
  /** Callback to invalidate frame */
  onInvalidate: (reason: string) => Promise<void>
}

/**
 * InvalidateFrame dialog component - for invalidating frames with cascade
 */
export function InvalidateFrame(props: InvalidateFrameProps) {
  const [reason, setReason] = createSignal("")
  const [isLoading, setIsLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  let inputRef: HTMLTextAreaElement | undefined

  // Calculate descendants that will be affected
  const descendantCount = createMemo(() => {
    if (!props.frame) return 0
    const descendants = getDescendants(props.allFrames, props.frame.sessionID)
    return descendants.length
  })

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
    if (props.visible && inputRef) {
      inputRef.focus()
    }
  })

  onCleanup(() => {
    document.removeEventListener("keydown", handleKeyDown)
  })

  // Reset state when dialog opens
  function resetState() {
    setReason("")
    setError(null)
    setIsLoading(false)
  }

  async function handleSubmit() {
    const reasonText = reason().trim()
    if (!reasonText) {
      setError("Reason is required for invalidation")
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      await props.onInvalidate(reasonText)
      resetState()
      props.onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to invalidate frame")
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
              <h2 class="text-14-semibold text-red-500">Invalidate Frame</h2>
              <p class="text-12-regular text-text-subtle mt-1 line-clamp-2">
                {props.frame!.goal}
              </p>
            </div>

            {/* Body */}
            <div class="p-4 space-y-4">
              {/* Warning about cascade */}
              <Show when={descendantCount() > 0}>
                <div class="px-3 py-2 bg-amber-500/10 border border-amber-500/30 rounded">
                  <div class="flex items-start gap-2">
                    <svg
                      class="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                    <div>
                      <p class="text-12-medium text-amber-700 dark:text-amber-400">
                        This will also invalidate {descendantCount()} child frame
                        {descendantCount() !== 1 ? "s" : ""}.
                      </p>
                      <p class="text-11-regular text-amber-600 dark:text-amber-500 mt-0.5">
                        All planned child frames will be cascade-invalidated.
                      </p>
                    </div>
                  </div>
                </div>
              </Show>

              {/* Reason input */}
              <div>
                <label class="block text-12-medium text-text-base mb-1.5">
                  Invalidation Reason <span class="text-red-500">*</span>
                </label>
                <textarea
                  ref={inputRef}
                  class="w-full px-3 py-2 bg-background-base border border-border-base rounded-md text-13-regular text-text-strong placeholder-text-subtle focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                  placeholder="Why is this frame being invalidated?"
                  rows={3}
                  value={reason()}
                  onInput={(e) => setReason(e.currentTarget.value)}
                  disabled={isLoading()}
                />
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
                class="px-3 py-1.5 text-12-medium text-white bg-red-500 hover:bg-red-600 rounded transition-colors disabled:opacity-50"
                onClick={handleSubmit}
                disabled={isLoading() || !reason().trim()}
              >
                {isLoading() ? "Invalidating..." : "Invalidate Frame"}
              </button>
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  )
}

export default InvalidateFrame
