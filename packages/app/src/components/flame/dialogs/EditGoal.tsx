/**
 * EditGoal Component
 * Phase 2.4: Inline goal editor component
 */

import { createSignal, onMount, onCleanup, Show, createEffect } from "solid-js"

export interface EditGoalProps {
  /** Current goal text */
  goal: string
  /** Whether editing is active */
  isEditing: boolean
  /** Callback to save new goal */
  onSave: (newGoal: string) => Promise<void>
  /** Callback to cancel editing */
  onCancel: () => void
  /** Optional CSS class */
  class?: string
}

/**
 * EditGoal component - inline goal editor with escape/enter handling
 */
export function EditGoal(props: EditGoalProps) {
  const [value, setValue] = createSignal(props.goal)
  const [isLoading, setIsLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  let inputRef: HTMLTextAreaElement | undefined

  // Reset value when goal changes or editing starts
  createEffect(() => {
    if (props.isEditing) {
      setValue(props.goal)
      setError(null)
    }
  })

  // Focus input when editing starts
  createEffect(() => {
    if (props.isEditing && inputRef) {
      inputRef.focus()
      inputRef.select()
    }
  })

  async function handleSave() {
    const newGoal = value().trim()
    if (!newGoal) {
      setError("Goal cannot be empty")
      return
    }

    if (newGoal === props.goal) {
      props.onCancel()
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      await props.onSave(newGoal)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save")
      setIsLoading(false)
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault()
      e.stopPropagation()
      props.onCancel()
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      e.stopPropagation()
      handleSave()
    }
  }

  function handleBlur() {
    // Small delay to allow button clicks to register
    setTimeout(() => {
      if (!isLoading()) {
        props.onCancel()
      }
    }, 150)
  }

  return (
    <Show
      when={props.isEditing}
      fallback={
        <span class={props.class ?? "text-12-medium text-text-strong"}>
          {props.goal}
        </span>
      }
    >
      <div class="space-y-1">
        <textarea
          ref={inputRef}
          class="w-full px-2 py-1 bg-background-base border border-accent-base rounded text-12-regular text-text-strong focus:outline-none focus:ring-2 focus:ring-accent-base resize-none"
          value={value()}
          onInput={(e) => setValue(e.currentTarget.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          disabled={isLoading()}
          rows={2}
        />
        <Show when={error()}>
          <p class="text-11-regular text-red-500">{error()}</p>
        </Show>
        <div class="flex gap-1 justify-end">
          <button
            class="px-2 py-0.5 text-11-medium text-text-subtle hover:text-text-base rounded transition-colors"
            onClick={props.onCancel}
            disabled={isLoading()}
          >
            Cancel
          </button>
          <button
            class="px-2 py-0.5 text-11-medium text-white bg-accent-base hover:bg-accent-hover rounded transition-colors disabled:opacity-50"
            onClick={handleSave}
            disabled={isLoading() || !value().trim()}
          >
            {isLoading() ? "..." : "Save"}
          </button>
        </div>
        <p class="text-10-regular text-text-subtle">
          Enter to save, Escape to cancel
        </p>
      </div>
    </Show>
  )
}

/**
 * Hook for managing edit goal state
 */
export function useEditGoal() {
  const [isEditing, setIsEditing] = createSignal(false)
  const [editingFrameId, setEditingFrameId] = createSignal<string | null>(null)

  function startEditing(frameId: string) {
    setEditingFrameId(frameId)
    setIsEditing(true)
  }

  function stopEditing() {
    setIsEditing(false)
    setEditingFrameId(null)
  }

  function isEditingFrame(frameId: string) {
    return isEditing() && editingFrameId() === frameId
  }

  return {
    isEditing,
    editingFrameId,
    startEditing,
    stopEditing,
    isEditingFrame,
  }
}

export default EditGoal
