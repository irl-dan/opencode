/**
 * FrameRect Component
 * Phase 2.2: Individual frame rectangle with status-based styling
 */

import { createMemo, type JSX } from "solid-js"
import type { HierarchyRectangularNode } from "d3-hierarchy"
import type { FrameMetadata, FrameStatus } from "./types"
import {
  STATUS_COLORS,
  STATUS_OPACITY,
  FRAME_DIMENSIONS,
  ANIMATION_DURATIONS,
} from "./constants"

/**
 * Extended frame node with layout coordinates from D3 partition
 */
export interface FrameNode {
  id: string
  data: FrameMetadata
  children?: FrameNode[]
}

/**
 * Props for FrameRect component
 */
export interface FrameRectProps {
  /** D3 partition node with layout coordinates */
  node: HierarchyRectangularNode<FrameNode>
  /** Whether this is the active frame */
  isActive: boolean
  /** Whether this is the selected frame */
  isSelected: boolean
  /** Whether this is the focused frame (keyboard navigation) */
  isFocused?: boolean
  /** Callback when frame is selected */
  onSelect: (id: string) => void
  /** Callback when frame is double-clicked */
  onDoubleClick: (id: string) => void
  /** Callback when mouse enters frame */
  onHover?: (e: MouseEvent) => void
  /** Callback when mouse moves over frame */
  onHoverMove?: (e: MouseEvent) => void
  /** Callback when mouse leaves frame */
  onHoverLeave?: () => void
  /** Callback when right-clicking frame */
  onContextMenu?: (e: MouseEvent) => void
  /** Transform offset for zoom/pan */
  transform?: { x: number; y: number; k: number }
}

/**
 * Get border style for a frame based on status and state
 */
function getBorderStyle(
  status: FrameStatus,
  isActive: boolean,
  isSelected: boolean,
  isFocused: boolean
): {
  stroke: string
  strokeWidth: number
  strokeDasharray: string
} {
  // Active frame gets white pulsing border
  if (isActive) {
    return {
      stroke: "#FFFFFF",
      strokeWidth: FRAME_DIMENSIONS.activeBorderWidth,
      strokeDasharray: "none",
    }
  }

  // Selected frame gets darker bold border
  if (isSelected) {
    return {
      stroke: "#1F2937", // gray-800
      strokeWidth: FRAME_DIMENSIONS.selectedBorderWidth,
      strokeDasharray: "none",
    }
  }

  // Focused frame gets blue dashed border
  if (isFocused) {
    return {
      stroke: "#60A5FA", // blue-400
      strokeWidth: 2,
      strokeDasharray: "4,2",
    }
  }

  // Planned frames get dashed border
  if (status === "planned") {
    return {
      stroke: "#6B7280", // gray-500
      strokeWidth: 1,
      strokeDasharray: "4,2",
    }
  }

  // Default: no border
  return {
    stroke: "none",
    strokeWidth: 0,
    strokeDasharray: "none",
  }
}

/**
 * Calculate the truncated label text based on available width
 */
function truncateLabel(text: string, availableWidth: number): string {
  // Rough estimate: ~7px per character for 12px font
  const charWidth = 7
  const maxChars = Math.floor((availableWidth - FRAME_DIMENSIONS.padding * 2) / charWidth)

  if (text.length <= maxChars) {
    return text
  }

  if (maxChars <= 3) {
    return text.substring(0, maxChars)
  }

  return text.substring(0, maxChars - 3) + "..."
}

/**
 * FrameRect component - renders a single frame rectangle with status styling
 */
export function FrameRect(props: FrameRectProps) {
  const status = () => props.node.data.data.status
  const goal = () => props.node.data.data.goal

  // Calculate dimensions from D3 partition layout
  const x = () => props.node.x0 ?? 0
  const y = () => props.node.y0 ?? 0
  const width = () => (props.node.x1 ?? 0) - (props.node.x0 ?? 0)
  const height = () => (props.node.y1 ?? 0) - (props.node.y0 ?? 0)

  // Status-based styling
  const fillColor = createMemo(() => STATUS_COLORS[status()])
  const opacity = createMemo(() => STATUS_OPACITY[status()])
  const borderStyle = createMemo(() =>
    getBorderStyle(status(), props.isActive, props.isSelected, props.isFocused ?? false)
  )

  // Label visibility and truncation
  const showLabel = createMemo(() => width() >= FRAME_DIMENSIONS.minLabelWidth)
  const label = createMemo(() => {
    if (!showLabel()) return ""
    return truncateLabel(goal(), width())
  })

  // Text color - white for most, darker for invalidated
  const textColor = createMemo(() => {
    if (status() === "invalidated") return "#4B5563" // gray-600
    return "#FFFFFF"
  })

  // Handle click
  function handleClick(e: MouseEvent) {
    e.stopPropagation()
    props.onSelect(props.node.data.id)
  }

  // Handle double click
  function handleDoubleClick(e: MouseEvent) {
    e.stopPropagation()
    props.onDoubleClick(props.node.data.id)
  }

  // Handle mouse enter
  function handleMouseEnter(e: MouseEvent) {
    props.onHover?.(e)
  }

  // Handle mouse move
  function handleMouseMove(e: MouseEvent) {
    props.onHoverMove?.(e)
  }

  // Handle mouse leave
  function handleMouseLeave() {
    props.onHoverLeave?.()
  }

  // Handle context menu (right-click)
  function handleContextMenu(e: MouseEvent) {
    props.onContextMenu?.(e)
  }

  return (
    <g
      class="frame-rect cursor-pointer"
      onClick={handleClick}
      onDblClick={handleDoubleClick}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onContextMenu={handleContextMenu}
      data-frame-id={props.node.data.id}
      data-status={status()}
      data-focused={props.isFocused ? "true" : "false"}
    >
      {/* Main rectangle */}
      <rect
        x={x()}
        y={y()}
        width={width()}
        height={height()}
        rx={FRAME_DIMENSIONS.borderRadius}
        ry={FRAME_DIMENSIONS.borderRadius}
        fill={fillColor()}
        opacity={opacity()}
        stroke={borderStyle().stroke}
        stroke-width={borderStyle().strokeWidth}
        stroke-dasharray={borderStyle().strokeDasharray}
        class="transition-all"
        style={{
          "transition-duration": `${ANIMATION_DURATIONS.statusChange}ms`,
        }}
      />

      {/* Active frame pulsing border overlay */}
      {props.isActive && (
        <rect
          x={x()}
          y={y()}
          width={width()}
          height={height()}
          rx={FRAME_DIMENSIONS.borderRadius}
          ry={FRAME_DIMENSIONS.borderRadius}
          fill="none"
          stroke="#FFFFFF"
          stroke-width={2}
          class="frame-rect-pulse"
          opacity={0.6}
        />
      )}

      {/* Label text */}
      {showLabel() && (
        <text
          x={x() + FRAME_DIMENSIONS.padding}
          y={y() + height() / 2}
          dominant-baseline="middle"
          fill={textColor()}
          font-size="12"
          font-weight={props.isActive || props.isSelected ? "500" : "400"}
          class="pointer-events-none select-none"
          style={{
            "text-shadow": status() !== "invalidated" ? "0 1px 2px rgba(0,0,0,0.3)" : "none",
          }}
        >
          {label()}
        </text>
      )}
    </g>
  )
}

export default FrameRect
