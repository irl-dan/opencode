/**
 * Flame Error Boundary
 * Phase 2.6: Error boundary wrapper for flame graph components
 */

import { ErrorBoundary as SolidErrorBoundary, type JSX, Show, createSignal } from "solid-js"

export interface FlameErrorFallbackProps {
  /** The error that was caught */
  error: Error
  /** Reset function to retry rendering */
  reset: () => void
}

/**
 * Error fallback UI component
 */
export function FlameErrorFallback(props: FlameErrorFallbackProps) {
  const [showDetails, setShowDetails] = createSignal(false)

  return (
    <div
      class="flex flex-col items-center justify-center h-full p-6 bg-background-base"
      role="alert"
      aria-labelledby="flame-error-title"
      aria-describedby="flame-error-description"
    >
      <div class="flex flex-col items-center gap-4 max-w-md text-center">
        {/* Error icon */}
        <div
          class="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center"
          aria-hidden="true"
        >
          <svg
            class="w-6 h-6 text-red-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>

        {/* Error message */}
        <div>
          <h3
            id="flame-error-title"
            class="text-14-semibold text-text-strong mb-1"
          >
            Something went wrong
          </h3>
          <p
            id="flame-error-description"
            class="text-12-regular text-text-subtle"
          >
            The flame graph encountered an error and could not render.
          </p>
        </div>

        {/* Error details toggle */}
        <button
          type="button"
          class="text-12-regular text-text-weak underline hover:text-text-base transition-colors"
          onClick={() => setShowDetails(!showDetails())}
          aria-expanded={showDetails()}
          aria-controls="flame-error-details"
        >
          {showDetails() ? "Hide details" : "Show details"}
        </button>

        {/* Error details */}
        <Show when={showDetails()}>
          <pre
            id="flame-error-details"
            class="w-full p-3 bg-gray-100 rounded text-11-regular text-red-600 overflow-auto max-h-32 text-left"
          >
            {props.error.message}
            {props.error.stack && `\n\n${props.error.stack}`}
          </pre>
        </Show>

        {/* Actions */}
        <div class="flex gap-2 mt-2">
          <button
            type="button"
            class="px-4 py-2 text-12-medium bg-accent-base text-white rounded hover:bg-accent-hover transition-colors focus:outline-none focus:ring-2 focus:ring-accent-base focus:ring-offset-2"
            onClick={props.reset}
          >
            Try again
          </button>
          <button
            type="button"
            class="px-4 py-2 text-12-medium text-text-base border border-border-base rounded hover:bg-background-hover transition-colors focus:outline-none focus:ring-2 focus:ring-accent-base focus:ring-offset-2"
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
        </div>
      </div>
    </div>
  )
}

export interface FlameErrorBoundaryProps {
  /** Child components to wrap */
  children: JSX.Element
  /** Optional custom fallback component */
  fallback?: (error: Error, reset: () => void) => JSX.Element
  /** Callback when an error is caught */
  onError?: (error: Error) => void
}

/**
 * Error boundary wrapper for flame graph components.
 * Catches errors in child components and displays a fallback UI.
 */
export function FlameErrorBoundary(props: FlameErrorBoundaryProps) {
  return (
    <SolidErrorBoundary
      fallback={(err, reset) => {
        // Log error for debugging
        console.error("[FlameErrorBoundary] Caught error:", err)

        // Call optional error handler
        props.onError?.(err)

        // Use custom fallback or default
        if (props.fallback) {
          return props.fallback(err, reset)
        }

        return <FlameErrorFallback error={err} reset={reset} />
      }}
    >
      {props.children}
    </SolidErrorBoundary>
  )
}

export default FlameErrorBoundary
