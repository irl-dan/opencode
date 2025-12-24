/**
 * Loading States
 * Phase 2.6: Loading UI components for flame graph
 */

import { Show, For, createSignal, onMount, onCleanup, type JSX, type Accessor } from "solid-js"

/**
 * Skeleton loader for frame rectangles
 */
export interface SkeletonLoaderProps {
  /** Number of skeleton rows to show */
  rows?: number
  /** Whether to animate the skeleton */
  animate?: boolean
  /** Additional CSS class */
  class?: string
}

export function SkeletonLoader(props: SkeletonLoaderProps) {
  const rows = () => props.rows ?? 4
  const animate = () => props.animate ?? true

  return (
    <div
      class={`space-y-2 p-4 ${props.class || ""}`}
      role="status"
      aria-label="Loading flame graph"
      aria-busy="true"
    >
      <For each={Array.from({ length: rows() }, (_, i) => i)}>
        {(index) => (
          <div
            class="flex gap-2"
            style={{ "padding-left": `${index * 16}px` }}
          >
            <div
              class={`h-6 rounded bg-gray-200 ${animate() ? "animate-pulse" : ""}`}
              style={{
                width: `${100 - index * 15}%`,
                "animation-delay": `${index * 100}ms`,
              }}
            />
          </div>
        )}
      </For>
      <span class="sr-only">Loading flame graph data...</span>
    </div>
  )
}

/**
 * Inline spinner for operations
 */
export interface InlineSpinnerProps {
  /** Size in pixels */
  size?: number
  /** Custom color */
  color?: string
  /** Accessible label */
  label?: string
  /** Additional CSS class */
  class?: string
}

export function InlineSpinner(props: InlineSpinnerProps) {
  const size = () => props.size ?? 16
  const color = () => props.color ?? "currentColor"
  const label = () => props.label ?? "Loading"

  return (
    <span
      class={`inline-flex items-center justify-center ${props.class || ""}`}
      role="status"
      aria-label={label()}
    >
      <svg
        class="animate-spin"
        style={{
          width: `${size()}px`,
          height: `${size()}px`,
          color: color(),
        }}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle
          class="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          stroke-width="4"
        />
        <path
          class="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
      <span class="sr-only">{label()}</span>
    </span>
  )
}

/**
 * Progress indicator for bulk operations
 */
export interface ProgressIndicatorProps {
  /** Current progress value (0-100) */
  value: number | Accessor<number>
  /** Maximum value */
  max?: number
  /** Whether the operation is indeterminate */
  indeterminate?: boolean
  /** Label to display */
  label?: string
  /** Whether to show percentage */
  showPercentage?: boolean
  /** Additional CSS class */
  class?: string
}

export function ProgressIndicator(props: ProgressIndicatorProps) {
  const value = () => typeof props.value === "function" ? props.value() : props.value
  const max = () => props.max ?? 100
  const percentage = () => Math.round((value() / max()) * 100)

  return (
    <div
      class={`w-full ${props.class || ""}`}
      role="progressbar"
      aria-valuenow={props.indeterminate ? undefined : value()}
      aria-valuemin={0}
      aria-valuemax={max()}
      aria-label={props.label || "Operation progress"}
    >
      <Show when={props.label || props.showPercentage}>
        <div class="flex justify-between items-center mb-1">
          <Show when={props.label}>
            <span class="text-12-regular text-text-base">{props.label}</span>
          </Show>
          <Show when={props.showPercentage && !props.indeterminate}>
            <span class="text-12-regular text-text-weak">{percentage()}%</span>
          </Show>
        </div>
      </Show>
      <div class="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          class={`h-full bg-accent-base rounded-full transition-all duration-300 ${
            props.indeterminate ? "animate-progress-indeterminate" : ""
          }`}
          style={{
            width: props.indeterminate ? "30%" : `${percentage()}%`,
          }}
        />
      </div>
    </div>
  )
}

/**
 * Operation status overlay
 */
export interface OperationOverlayProps {
  /** Whether the overlay is visible */
  visible: boolean | Accessor<boolean>
  /** Operation message */
  message?: string
  /** Show cancel button */
  showCancel?: boolean
  /** Cancel callback */
  onCancel?: () => void
  /** Children to overlay */
  children?: JSX.Element
}

export function OperationOverlay(props: OperationOverlayProps) {
  const visible = () => typeof props.visible === "function" ? props.visible() : props.visible

  return (
    <div class="relative">
      {props.children}
      <Show when={visible()}>
        <div
          class="absolute inset-0 bg-background-base/80 flex flex-col items-center justify-center gap-3 z-10"
          role="status"
          aria-live="polite"
        >
          <InlineSpinner size={24} />
          <Show when={props.message}>
            <span class="text-12-regular text-text-base">{props.message}</span>
          </Show>
          <Show when={props.showCancel && props.onCancel}>
            <button
              type="button"
              class="px-3 py-1 text-12-medium text-text-base border border-border-base rounded hover:bg-background-hover transition-colors"
              onClick={props.onCancel}
            >
              Cancel
            </button>
          </Show>
        </div>
      </Show>
    </div>
  )
}

/**
 * Debounced loading state hook
 * Shows loading state only after a delay to prevent flickering
 */
export function useDebouncedLoading(
  loading: Accessor<boolean>,
  delayMs: number = 200
): Accessor<boolean> {
  const [debouncedLoading, setDebouncedLoading] = createSignal(false)
  let timeoutId: ReturnType<typeof setTimeout> | undefined

  onMount(() => {
    // Watch for loading changes
    const checkLoading = () => {
      if (loading()) {
        // Start timer to show loading
        timeoutId = setTimeout(() => {
          if (loading()) {
            setDebouncedLoading(true)
          }
        }, delayMs)
      } else {
        // Clear any pending timer and hide loading immediately
        if (timeoutId) {
          clearTimeout(timeoutId)
          timeoutId = undefined
        }
        setDebouncedLoading(false)
      }
    }

    // Check initial state
    checkLoading()

    // Set up interval to check for changes (SolidJS reactive alternative)
    const interval = setInterval(checkLoading, 50)

    onCleanup(() => {
      clearInterval(interval)
      if (timeoutId) {
        clearTimeout(timeoutId)
      }
    })
  })

  return debouncedLoading
}

export default {
  SkeletonLoader,
  InlineSpinner,
  ProgressIndicator,
  OperationOverlay,
  useDebouncedLoading,
}
