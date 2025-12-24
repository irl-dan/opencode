/**
 * Flame Graph Visualization
 * Phase 2.3: Enhanced D3 visualization with partition layout, zoom/pan, tooltips, and focus
 */

import { createEffect, createMemo, createSignal, onMount, onCleanup, For, Show } from "solid-js"
import { useFlame } from "./FlameProvider"
import { FrameRect, type FrameNode } from "./FrameRect"
import { ConnectionLines } from "./Connection"
import { ZoomControls } from "./ZoomControls"
import { Tooltip, useTooltip } from "./Tooltip"
import { useLayout } from "./hooks/useLayout"
import { useZoom } from "./hooks/useZoom"
import {
  STATUS_COLORS,
  FRAME_DIMENSIONS,
  ANIMATION_DURATIONS,
} from "./constants"
import type { D3HierarchyNode, FrameMetadata } from "./types"
import "./styles.css"

/**
 * FlameGraph component - renders the frame tree as an interactive icicle chart
 */
export function FlameGraph() {
  const flame = useFlame()

  let containerRef: HTMLDivElement | undefined
  let svgRef: SVGSVGElement | undefined
  let contentGroupRef: SVGGElement | undefined

  // Tooltip state
  const tooltip = useTooltip()

  // Use layout hook for D3 partition computation
  const { dimensions, layout, nodes, initLayout, recalculate } = useLayout(
    () => flame.treeData()
  )

  // Use zoom hook for pan/zoom behavior
  const { state: zoomState, controls: zoomControls, initZoom } = useZoom({
    onZoomChange: (state) => {
      // Hide tooltip when zooming
      tooltip.hideImmediately()
    },
  })

  // Initialize layout and zoom on mount
  onMount(() => {
    if (containerRef) {
      initLayout(containerRef)
    }

    // Small delay to ensure DOM is ready
    requestAnimationFrame(() => {
      if (svgRef && contentGroupRef) {
        initZoom(svgRef, contentGroupRef)
      }
    })
  })

  // Handle frame selection
  function handleFrameSelect(id: string) {
    flame.actions.selectFrame(id)
  }

  // Handle frame double-click (for future navigation)
  function handleFrameDoubleClick(id: string) {
    // Will be used for navigating to session or expanding details
    flame.actions.navigateToFrame(id)
  }

  // Handle background click to deselect
  function handleBackgroundClick(e: MouseEvent) {
    if (e.target === svgRef) {
      flame.actions.selectFrame(null)
    }
  }

  // Handle frame hover for tooltip
  function handleFrameHover(frame: FrameMetadata, e: MouseEvent) {
    tooltip.show(frame, e.clientX, e.clientY)
  }

  // Handle frame hover move for tooltip position update
  function handleFrameHoverMove(e: MouseEvent) {
    tooltip.updatePosition(e.clientX, e.clientY)
  }

  // Handle frame hover leave
  function handleFrameHoverLeave() {
    tooltip.hide()
  }

  // Handle right-click for context menu
  function handleFrameContextMenu(id: string, e: MouseEvent) {
    e.preventDefault()
    // Select the frame on right-click
    flame.actions.selectFrame(id)
    // Context menu will be handled by ContextMenu component
    // Dispatch custom event for context menu
    const event = new CustomEvent("flame:contextmenu", {
      detail: { frameId: id, x: e.clientX, y: e.clientY },
    })
    document.dispatchEvent(event)
  }

  // Current zoom scale as percentage
  const zoomPercentage = createMemo(() => {
    return Math.round(zoomState().scale * 100)
  })

  return (
    <div
      ref={containerRef}
      class="flame-graph-container relative w-full h-full overflow-hidden"
    >
      {/* SVG Canvas */}
      <svg
        ref={svgRef}
        class="w-full h-full flame-graph-svg"
        viewBox={`0 0 ${dimensions().width} ${dimensions().height}`}
        preserveAspectRatio="xMidYMid meet"
        onClick={handleBackgroundClick}
      >
        {/* Definitions for filters and gradients */}
        <defs>
          {/* Drop shadow for selected frames */}
          <filter id="frame-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity="0.3" />
          </filter>

          {/* Glow effect for active frame */}
          <filter id="active-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Content group - this gets transformed by zoom */}
        <g ref={contentGroupRef} class="flame-graph-content">
          {/* Connection lines (render first, behind frames) */}
          <Show when={layout()}>
            {(root) => <ConnectionLines root={root()} />}
          </Show>

          {/* Frame rectangles */}
          <For each={nodes()}>
            {(node) => (
              <FrameRect
                node={node}
                isActive={node.data.id === flame.state.activeFrameID}
                isSelected={node.data.id === flame.selectedFrameID()}
                isFocused={node.data.id === flame.focusedFrameID()}
                onSelect={handleFrameSelect}
                onDoubleClick={handleFrameDoubleClick}
                onHover={(e) => handleFrameHover(node.data.data, e)}
                onHoverMove={handleFrameHoverMove}
                onHoverLeave={handleFrameHoverLeave}
                onContextMenu={(e) => handleFrameContextMenu(node.data.id, e)}
              />
            )}
          </For>
        </g>
      </svg>

      {/* Zoom Controls */}
      <ZoomControls
        zoomLevel={zoomPercentage()}
        onZoomIn={zoomControls.zoomIn}
        onZoomOut={zoomControls.zoomOut}
        onReset={zoomControls.resetView}
      />

      {/* Tooltip */}
      <Tooltip
        frame={tooltip.frame()}
        position={tooltip.position()}
        visible={tooltip.visible()}
      />

      {/* Debug info (development only) */}
      {/* Uncomment for debugging:
      <div class="absolute bottom-2 left-2 text-xs text-gray-400 font-mono">
        {dimensions().width}x{dimensions().height} | {nodes().length} nodes | {zoomPercentage()}%
      </div>
      */}
    </div>
  )
}

export default FlameGraph
