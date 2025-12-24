/**
 * FrameDetails Artifacts Component
 * Phase 2.3: Display and manage frame artifacts
 */

import { Show, For } from "solid-js"

/**
 * Props for Artifacts component
 */
export interface ArtifactsProps {
  /** List of artifact paths/names */
  artifacts: string[]
  /** Callback to add an artifact (stub for Phase 2.4) */
  onAdd?: () => void
  /** Callback to remove an artifact (stub for Phase 2.4) */
  onRemove?: (artifact: string) => void
}

/**
 * Extract filename from path for display
 */
function getFilename(path: string): string {
  const parts = path.split("/")
  return parts[parts.length - 1] || path
}

/**
 * Get file icon based on extension
 */
function getFileIcon(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() || ""
  switch (ext) {
    case "ts":
    case "tsx":
      return "TS"
    case "js":
    case "jsx":
      return "JS"
    case "json":
      return "{}"
    case "md":
      return "MD"
    case "css":
      return "CS"
    case "html":
      return "<>"
    default:
      return "F"
  }
}

/**
 * Artifacts component - displays list of frame artifacts
 */
export function Artifacts(props: ArtifactsProps) {
  return (
    <div class="frame-details-section p-4">
      {/* Section header */}
      <div class="flex items-center justify-between mb-2">
        <h4 class="text-12-medium text-text-base flex items-center gap-2">
          Artifacts
          <span class="text-11-regular text-text-weak">
            ({props.artifacts.length})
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
      <Show when={props.artifacts.length === 0}>
        <div class="text-12-regular text-text-subtle italic py-2">
          No artifacts recorded
        </div>
      </Show>

      {/* Artifact list */}
      <Show when={props.artifacts.length > 0}>
        <ul class="space-y-1">
          <For each={props.artifacts}>
            {(artifact) => (
              <li class="flex items-center justify-between group py-1 px-2 -mx-2 rounded hover:bg-background-hover">
                <div class="flex items-center gap-2 min-w-0">
                  {/* File icon */}
                  <span class="text-10-medium text-text-subtle bg-background-surface px-1 rounded shrink-0">
                    {getFileIcon(artifact)}
                  </span>
                  {/* Filename and path */}
                  <div class="min-w-0">
                    <div class="text-12-regular text-text-base truncate">
                      {getFilename(artifact)}
                    </div>
                    <Show when={artifact !== getFilename(artifact)}>
                      <div class="text-10-regular text-text-subtle truncate">
                        {artifact}
                      </div>
                    </Show>
                  </div>
                </div>
                {/* Remove button */}
                <Show when={props.onRemove}>
                  <button
                    class="opacity-0 group-hover:opacity-100 p-1 text-text-weak hover:text-red-500 transition-opacity"
                    onClick={() => props.onRemove?.(artifact)}
                    title="Remove artifact"
                    aria-label={`Remove ${artifact}`}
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

export default Artifacts
