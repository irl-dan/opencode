/**
 * useZoom Hook
 * Phase 2.2: D3 zoom behavior management for flame graph
 */

import { createSignal, onCleanup, type Accessor } from "solid-js"
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from "d3-zoom"
import { select, type Selection } from "d3-selection"
import { ZOOM_CONFIG, ANIMATION_DURATIONS } from "../constants"

/**
 * Zoom state interface
 */
export interface ZoomState {
  /** Current zoom transform */
  transform: ZoomTransform
  /** Current scale factor */
  scale: number
  /** Current x translation */
  translateX: number
  /** Current y translation */
  translateY: number
}

/**
 * Zoom controls interface
 */
export interface ZoomControls {
  /** Zoom in by one step */
  zoomIn: () => void
  /** Zoom out by one step */
  zoomOut: () => void
  /** Reset to default view */
  resetView: () => void
  /** Set specific zoom level */
  setZoom: (scale: number) => void
  /** Pan to specific position */
  panTo: (x: number, y: number) => void
  /** Center on a specific node */
  centerOn: (x: number, y: number, width: number, height: number) => void
}

/**
 * useZoom hook options
 */
export interface UseZoomOptions {
  /** Minimum scale factor */
  minScale?: number
  /** Maximum scale factor */
  maxScale?: number
  /** Zoom step for button controls */
  zoomStep?: number
  /** Transition duration in ms */
  transitionDuration?: number
  /** Callback when zoom changes */
  onZoomChange?: (state: ZoomState) => void
}

/**
 * useZoom hook return type
 */
export interface UseZoomReturn {
  /** Current zoom state */
  state: Accessor<ZoomState>
  /** Zoom control functions */
  controls: ZoomControls
  /** Initialize zoom on an SVG element */
  initZoom: (svgElement: SVGSVGElement, contentGroup: SVGGElement) => void
  /** Cleanup zoom behavior */
  cleanup: () => void
}

/**
 * Hook for managing D3 zoom behavior on SVG elements
 */
export function useZoom(options: UseZoomOptions = {}): UseZoomReturn {
  const {
    minScale = ZOOM_CONFIG.minScale,
    maxScale = ZOOM_CONFIG.maxScale,
    zoomStep = ZOOM_CONFIG.zoomStep,
    transitionDuration = ANIMATION_DURATIONS.zoom,
    onZoomChange,
  } = options

  // State
  const [state, setState] = createSignal<ZoomState>({
    transform: zoomIdentity,
    scale: 1,
    translateX: 0,
    translateY: 0,
  })

  // D3 zoom behavior and element references
  let zoomBehavior: ZoomBehavior<SVGSVGElement, unknown> | null = null
  let svgSelection: Selection<SVGSVGElement, unknown, null, undefined> | null = null
  let contentGroup: SVGGElement | null = null

  /**
   * Update state from D3 transform
   */
  function updateState(transform: ZoomTransform): void {
    const newState: ZoomState = {
      transform,
      scale: transform.k,
      translateX: transform.x,
      translateY: transform.y,
    }
    setState(newState)
    onZoomChange?.(newState)
  }

  /**
   * Initialize zoom behavior on SVG element
   */
  function initZoom(svgElement: SVGSVGElement, groupElement: SVGGElement): void {
    contentGroup = groupElement

    // Create D3 zoom behavior
    zoomBehavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([minScale, maxScale])
      .on("zoom", (event: { transform: ZoomTransform }) => {
        // Apply transform to content group
        if (contentGroup) {
          contentGroup.setAttribute("transform", event.transform.toString())
        }
        updateState(event.transform)
      })

    // Apply zoom behavior to SVG
    svgSelection = select(svgElement)
    svgSelection.call(zoomBehavior)

    // Disable double-click zoom (we use it for frame actions)
    svgSelection.on("dblclick.zoom", null)
  }

  /**
   * Cleanup zoom behavior
   */
  function cleanup(): void {
    if (svgSelection) {
      svgSelection.on(".zoom", null)
    }
    zoomBehavior = null
    svgSelection = null
    contentGroup = null
  }

  /**
   * Apply transform with transition
   */
  function applyTransform(transform: ZoomTransform, animate: boolean = true): void {
    if (!svgSelection || !zoomBehavior) return

    if (animate) {
      // Use any to bypass the complex d3 type overloads for transitions
      const transition = svgSelection.transition().duration(transitionDuration) as unknown
      ;(transition as { call: (fn: unknown, transform: ZoomTransform) => void }).call(
        zoomBehavior.transform,
        transform
      )
    } else {
      svgSelection.call(zoomBehavior.transform, transform)
    }
  }

  // Zoom controls
  const controls: ZoomControls = {
    zoomIn(): void {
      const current = state().transform
      const newScale = Math.min(current.k + zoomStep, maxScale)
      const newTransform = current.scale(newScale / current.k)
      applyTransform(newTransform)
    },

    zoomOut(): void {
      const current = state().transform
      const newScale = Math.max(current.k - zoomStep, minScale)
      const newTransform = current.scale(newScale / current.k)
      applyTransform(newTransform)
    },

    resetView(): void {
      applyTransform(zoomIdentity)
    },

    setZoom(scale: number): void {
      const clampedScale = Math.max(minScale, Math.min(maxScale, scale))
      const current = state().transform
      const newTransform = current.scale(clampedScale / current.k)
      applyTransform(newTransform)
    },

    panTo(x: number, y: number): void {
      const current = state().transform
      const newTransform = zoomIdentity.translate(x, y).scale(current.k)
      applyTransform(newTransform)
    },

    centerOn(x: number, y: number, viewWidth: number, viewHeight: number): void {
      const current = state().transform
      // Calculate center position
      const centerX = viewWidth / 2 - x * current.k
      const centerY = viewHeight / 2 - y * current.k
      const newTransform = zoomIdentity.translate(centerX, centerY).scale(current.k)
      applyTransform(newTransform)
    },
  }

  // Cleanup on unmount
  onCleanup(() => {
    cleanup()
  })

  return {
    state,
    controls,
    initZoom,
    cleanup,
  }
}

export default useZoom
