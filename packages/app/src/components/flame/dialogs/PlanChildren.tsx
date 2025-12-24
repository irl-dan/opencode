/**
 * PlanChildren Dialog
 * Phase 2.4: Dialog for planning multiple child frames at once
 */

import { createSignal, onMount, onCleanup, Show, For, createMemo } from "solid-js"
import { Portal } from "solid-js/web"
import type { FrameMetadata } from "../types"

export interface PlanChildrenProps {
  /** Whether dialog is visible */
  visible: boolean
  /** Parent frame to plan children under */
  parentFrame: FrameMetadata | null
  /** Callback to close dialog */
  onClose: () => void
  /** Callback to create planned frames */
  onCreate: (goals: string[]) => Promise<void>
}

interface GoalItem {
  id: number
  goal: string
}

let nextId = 0

/**
 * PlanChildren dialog component - for planning multiple child frames
 */
export function PlanChildren(props: PlanChildrenProps) {
  const [goals, setGoals] = createSignal<GoalItem[]>([
    { id: nextId++, goal: "" },
    { id: nextId++, goal: "" },
    { id: nextId++, goal: "" },
  ])
  const [isLoading, setIsLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  // Get valid goals (non-empty)
  const validGoals = createMemo(() =>
    goals()
      .map((g) => g.goal.trim())
      .filter((g) => g.length > 0)
  )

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
    setGoals([
      { id: nextId++, goal: "" },
      { id: nextId++, goal: "" },
      { id: nextId++, goal: "" },
    ])
    setError(null)
    setIsLoading(false)
  }

  function updateGoal(id: number, value: string) {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, goal: value } : g))
    )
  }

  function addGoal() {
    setGoals((prev) => [...prev, { id: nextId++, goal: "" }])
  }

  function removeGoal(id: number) {
    setGoals((prev) => prev.filter((g) => g.id !== id))
  }

  async function handleSubmit() {
    const goalsToCreate = validGoals()
    if (goalsToCreate.length === 0) {
      setError("At least one goal is required")
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      await props.onCreate(goalsToCreate)
      resetState()
      props.onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create frames")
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
            class="bg-background-surface border border-border-base rounded-lg shadow-xl w-full max-w-lg mx-4 max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div class="px-4 py-3 border-b border-border-weak-base">
              <h2 class="text-14-semibold text-text-strong">Plan Child Frames</h2>
              <Show when={props.parentFrame}>
                <p class="text-12-regular text-text-subtle mt-1">
                  Parent: {props.parentFrame!.goal.substring(0, 50)}
                  {props.parentFrame!.goal.length > 50 ? "..." : ""}
                </p>
              </Show>
            </div>

            {/* Body */}
            <div class="p-4 space-y-3 overflow-y-auto flex-1">
              <p class="text-12-regular text-text-subtle mb-3">
                Plan multiple child frames at once. They will be created in "planned" status.
              </p>

              <For each={goals()}>
                {(item, index) => (
                  <div class="flex gap-2 items-start">
                    <span class="text-12-medium text-text-subtle w-6 pt-2">
                      {index() + 1}.
                    </span>
                    <input
                      type="text"
                      class="flex-1 px-3 py-2 bg-background-base border border-border-base rounded-md text-13-regular text-text-strong placeholder-text-subtle focus:outline-none focus:ring-2 focus:ring-accent-base"
                      placeholder="Goal for this frame..."
                      value={item.goal}
                      onInput={(e) => updateGoal(item.id, e.currentTarget.value)}
                      disabled={isLoading()}
                    />
                    <Show when={goals().length > 1}>
                      <button
                        class="p-2 text-text-subtle hover:text-red-500 transition-colors"
                        onClick={() => removeGoal(item.id)}
                        disabled={isLoading()}
                        title="Remove goal"
                      >
                        <svg
                          class="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </Show>
                  </div>
                )}
              </For>

              {/* Add button */}
              <button
                class="w-full py-2 border border-dashed border-border-base text-12-medium text-text-subtle hover:border-accent-base hover:text-accent-base rounded transition-colors"
                onClick={addGoal}
                disabled={isLoading()}
              >
                + Add another goal
              </button>

              {/* Error message */}
              <Show when={error()}>
                <div class="px-3 py-2 bg-red-500/10 border border-red-500/30 rounded text-12-regular text-red-500">
                  {error()}
                </div>
              </Show>
            </div>

            {/* Footer */}
            <div class="px-4 py-3 border-t border-border-weak-base flex justify-between items-center">
              <span class="text-12-regular text-text-subtle">
                {validGoals().length} frame{validGoals().length !== 1 ? "s" : ""} to create
              </span>
              <div class="flex gap-2">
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
                  disabled={isLoading() || validGoals().length === 0}
                >
                  {isLoading() ? "Creating..." : `Plan ${validGoals().length} Frame${validGoals().length !== 1 ? "s" : ""}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  )
}

export default PlanChildren
