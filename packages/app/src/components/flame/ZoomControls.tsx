/**
 * ZoomControls Component
 * Phase 2.2: Zoom UI controls for flame graph
 */

import { Show } from "solid-js"
import { ZOOM_CONFIG } from "./constants"

/**
 * Props for ZoomControls component
 */
export interface ZoomControlsProps {
  /** Current zoom level as percentage (e.g., 100 for 100%) */
  zoomLevel: number
  /** Callback for zoom in */
  onZoomIn: () => void
  /** Callback for zoom out */
  onZoomOut: () => void
  /** Callback for reset view */
  onReset: () => void
  /** Whether controls are disabled */
  disabled?: boolean
}

/**
 * ZoomControls component - provides zoom in, zoom out, and reset buttons
 */
export function ZoomControls(props: ZoomControlsProps) {
  const minZoom = ZOOM_CONFIG.minScale * 100
  const maxZoom = ZOOM_CONFIG.maxScale * 100

  const canZoomIn = () => props.zoomLevel < maxZoom
  const canZoomOut = () => props.zoomLevel > minZoom
  const isAtDefault = () => props.zoomLevel === 100

  return (
    <div class="zoom-controls absolute bottom-3 right-3 flex items-center gap-1 bg-background-base/90 backdrop-blur-sm rounded-lg shadow-lg border border-border-weak-base p-1">
      {/* Zoom Out Button */}
      <button
        type="button"
        onClick={() => props.onZoomOut()}
        disabled={props.disabled || !canZoomOut()}
        class="zoom-button w-7 h-7 flex items-center justify-center rounded text-text-base hover:bg-background-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        title="Zoom out"
        aria-label="Zoom out"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {/* Zoom Level Indicator */}
      <div
        class="zoom-level min-w-[48px] text-center text-11-medium text-text-weak select-none"
        title={`Zoom: ${props.zoomLevel}%`}
      >
        {props.zoomLevel}%
      </div>

      {/* Zoom In Button */}
      <button
        type="button"
        onClick={() => props.onZoomIn()}
        disabled={props.disabled || !canZoomIn()}
        class="zoom-button w-7 h-7 flex items-center justify-center rounded text-text-base hover:bg-background-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        title="Zoom in"
        aria-label="Zoom in"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {/* Separator */}
      <div class="w-px h-4 bg-border-weak-base mx-0.5" />

      {/* Reset Button */}
      <button
        type="button"
        onClick={() => props.onReset()}
        disabled={props.disabled || isAtDefault()}
        class="zoom-button w-7 h-7 flex items-center justify-center rounded text-text-base hover:bg-background-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        title="Reset view"
        aria-label="Reset view"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
      </button>
    </div>
  )
}

export default ZoomControls
