/**
 * Connection Component
 * Phase 2.2: Parent-child connection lines between frames
 */

import { createMemo, For } from "solid-js"
import type { HierarchyRectangularNode } from "d3-hierarchy"
import type { FrameNode } from "./FrameRect"
import type { FrameStatus } from "./types"
import { ANIMATION_DURATIONS } from "./constants"

/**
 * Props for Connection component
 */
export interface ConnectionProps {
  /** Parent node */
  parent: HierarchyRectangularNode<FrameNode>
  /** Child node */
  child: HierarchyRectangularNode<FrameNode>
  /** Whether to show planned style (dashed) */
  isPlanned?: boolean
}

/**
 * Props for ConnectionLines component (renders all connections)
 */
export interface ConnectionLinesProps {
  /** Root node of the hierarchy */
  root: HierarchyRectangularNode<FrameNode>
}

/**
 * Get stroke style based on frame statuses
 */
function getStrokeStyle(
  parentStatus: FrameStatus,
  childStatus: FrameStatus
): { stroke: string; strokeDasharray: string; opacity: number } {
  // If either is invalidated, dim the connection
  if (parentStatus === "invalidated" || childStatus === "invalidated") {
    return {
      stroke: "#9CA3AF", // gray-400
      strokeDasharray: "none",
      opacity: 0.3,
    }
  }

  // If child is planned, use dashed line
  if (childStatus === "planned") {
    return {
      stroke: "#9CA3AF", // gray-400
      strokeDasharray: "4,2",
      opacity: 0.6,
    }
  }

  // Active/in-progress connections
  if (parentStatus === "in_progress" || childStatus === "in_progress") {
    return {
      stroke: "#3B82F6", // blue-500
      strokeDasharray: "none",
      opacity: 0.5,
    }
  }

  // Default connection style
  return {
    stroke: "#6B7280", // gray-500
    strokeDasharray: "none",
    opacity: 0.4,
  }
}

/**
 * Connection component - renders a single parent-child connection line
 */
export function Connection(props: ConnectionProps) {
  // Calculate connection points
  // Parent bottom center to child top center
  const parentCenterX = createMemo(() => {
    const x0 = props.parent.x0 ?? 0
    const x1 = props.parent.x1 ?? 0
    return (x0 + x1) / 2
  })

  const parentBottomY = createMemo(() => props.parent.y1 ?? 0)

  const childCenterX = createMemo(() => {
    const x0 = props.child.x0 ?? 0
    const x1 = props.child.x1 ?? 0
    return (x0 + x1) / 2
  })

  const childTopY = createMemo(() => props.child.y0 ?? 0)

  // Get stroke styling
  const strokeStyle = createMemo(() =>
    getStrokeStyle(
      props.parent.data.data.status,
      props.child.data.data.status
    )
  )

  // Create path data for curved connection
  // Uses a simple bezier curve from parent bottom to child top
  const pathData = createMemo(() => {
    const x1 = parentCenterX()
    const y1 = parentBottomY()
    const x2 = childCenterX()
    const y2 = childTopY()

    // Control point offset (vertical distance / 2)
    const controlOffset = (y2 - y1) / 2

    return `M ${x1} ${y1} C ${x1} ${y1 + controlOffset}, ${x2} ${y2 - controlOffset}, ${x2} ${y2}`
  })

  return (
    <path
      d={pathData()}
      fill="none"
      stroke={strokeStyle().stroke}
      stroke-width={1.5}
      stroke-dasharray={strokeStyle().strokeDasharray}
      opacity={strokeStyle().opacity}
      class="connection-line transition-all pointer-events-none"
      style={{
        "transition-duration": `${ANIMATION_DURATIONS.statusChange}ms`,
      }}
    />
  )
}

/**
 * Recursively collect all parent-child pairs from the hierarchy
 */
function collectConnections(
  node: HierarchyRectangularNode<FrameNode>
): Array<{ parent: HierarchyRectangularNode<FrameNode>; child: HierarchyRectangularNode<FrameNode> }> {
  const connections: Array<{
    parent: HierarchyRectangularNode<FrameNode>
    child: HierarchyRectangularNode<FrameNode>
  }> = []

  if (node.children) {
    for (const child of node.children) {
      // Skip virtual root connections
      if (node.data.id !== "__virtual_root__") {
        connections.push({ parent: node, child })
      }
      // Recurse into children
      connections.push(...collectConnections(child))
    }
  }

  return connections
}

/**
 * ConnectionLines component - renders all connection lines in the hierarchy
 */
export function ConnectionLines(props: ConnectionLinesProps) {
  const connections = createMemo(() => collectConnections(props.root))

  return (
    <g class="connections">
      <For each={connections()}>
        {(conn) => (
          <Connection parent={conn.parent} child={conn.child} />
        )}
      </For>
    </g>
  )
}

export default Connection
