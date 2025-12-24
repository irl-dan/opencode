/**
 * PushFrame Dialog
 * Phase 2.4: Dialog for creating new frames (push child frame)
 */

import { createSignal, onMount, onCleanup, Show } from "solid-js"
import { Portal } from "solid-js/web"
import type { FrameMetadata } from "../types"

export interface PushFrameProps {
  /** Whether dialog is visible */
  visible: boolean
  /** Parent frame to create child under */
  parentFrame: FrameMetadata | null
  /** Callback to close dialog */
  onClose: () => void
  /** Callback to create frame */
  onCreate: (goal: string, startImmediately: boolean) => Promise<void>
}

/**
 * PushFrame dialog component - for creating new child frames
 */
export function PushFrame(props: PushFrameProps) {
  const [goal, setGoal] = createSignal("")
  const [startImmediately, setStartImmediately] = createSignal(true)
  const [isLoading, setIsLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  let inputRef: HTMLTextAreaElement | undefined

  // Focus input when dialog opens
  onMount(() => {
    if (props.visible && inputRef) {
      inputRef.focus()
    }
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
  })

  onCleanup(() => {
    document.removeEventListener("keydown", handleKeyDown)
  })

  // Reset state when dialog opens
  function resetState() {
    setGoal("")
    setStartImmediately(true)
    setError(null)
    setIsLoading(false)
  }

  async function handleSubmit() {
    const goalText = goal().trim()
    if (!goalText) {
      setError("Goal is required")
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      await props.onCreate(goalText, startImmediately())
      resetState()
      props.onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create frame")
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
    <Show when={props.visible}>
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
              <h2 class="text-14-semibold text-text-strong">
                {startImmediately() ? "Push New Frame" : "Plan New Frame"}
              </h2>
              <Show when={props.parentFrame}>
                <p class="text-12-regular text-text-subtle mt-1">
                  Parent: {props.parentFrame!.goal.substring(0, 50)}
                  {props.parentFrame!.goal.length > 50 ? "..." : ""}
                </p>
              </Show>
            </div>

            {/* Body */}
            <div class="p-4 space-y-4">
              {/* Goal input */}
              <div>
                <label class="block text-12-medium text-text-base mb-1.5">
                  Goal
                </label>
                <textarea
                  ref={inputRef}
                  class="w-full px-3 py-2 bg-background-base border border-border-base rounded-md text-13-regular text-text-strong placeholder-text-subtle focus:outline-none focus:ring-2 focus:ring-accent-base resize-none"
                  placeholder="What should this frame accomplish?"
                  rows={3}
                  value={goal()}
                  onInput={(e) => setGoal(e.currentTarget.value)}
                  disabled={isLoading()}
                />
              </div>

              {/* Start immediately checkbox */}
              <div class="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="startImmediately"
                  checked={startImmediately()}
                  onChange={(e) => setStartImmediately(e.currentTarget.checked)}
                  class="w-4 h-4 rounded border-border-base text-accent-base focus:ring-accent-base"
                  disabled={isLoading()}
                />
                <label
                  for="startImmediately"
                  class="text-12-regular text-text-base cursor-pointer"
                >
                  Start immediately (vs. plan for later)
                </label>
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
                class="px-3 py-1.5 text-12-medium text-white bg-accent-base hover:bg-accent-hover rounded transition-colors disabled:opacity-50"
                onClick={handleSubmit}
                disabled={isLoading() || !goal().trim()}
              >
                {isLoading()
                  ? "Creating..."
                  : startImmediately()
                    ? "Push Frame"
                    : "Plan Frame"}
              </button>
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  )
}

export default PushFrame
