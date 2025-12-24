/**
 * useLayout Hook
 * Phase 2.2: D3 partition layout computation for flame graph
 */

import { createSignal, createMemo, onCleanup, type Accessor } from "solid-js"
import { hierarchy, partition, type HierarchyRectangularNode, type HierarchyNode } from "d3-hierarchy"
import type { D3HierarchyNode } from "../types"
import type { FrameNode } from "../FrameRect"
import { FRAME_DIMENSIONS } from "../constants"

/**
 * Layout dimensions
 */
export interface LayoutDimensions {
  width: number
  height: number
}

/**
 * Layout configuration options
 */
export interface UseLayoutOptions {
  /** Padding around the layout */
  padding?: number
  /** Minimum frame height */
  minFrameHeight?: number
  /** Gap between frames */
  gap?: number
  /** Debounce delay for resize */
  debounceDelay?: number
}

/**
 * useLayout hook return type
 */
export interface UseLayoutReturn {
  /** Current container dimensions */
  dimensions: Accessor<LayoutDimensions>
  /** Computed layout nodes */
  layout: Accessor<HierarchyRectangularNode<FrameNode> | null>
  /** All nodes as a flat array */
  nodes: Accessor<HierarchyRectangularNode<FrameNode>[]>
  /** Initialize layout with container ref */
  initLayout: (container: HTMLElement) => void
  /** Force layout recalculation */
  recalculate: () => void
}

/**
 * Convert D3HierarchyNode to FrameNode format for D3 hierarchy
 */
function convertToFrameNode(node: D3HierarchyNode): FrameNode {
  return {
    id: node.id,
    data: node.data,
    children: node.children?.map(convertToFrameNode),
  }
}

/**
 * Hook for computing D3 partition layout with responsive dimensions
 */
export function useLayout(
  treeData: Accessor<D3HierarchyNode | null>,
  options: UseLayoutOptions = {}
): UseLayoutReturn {
  const {
    padding = 8,
    minFrameHeight = FRAME_DIMENSIONS.minHeight,
    gap = FRAME_DIMENSIONS.gap,
    debounceDelay = 100,
  } = options

  // State
  const [dimensions, setDimensions] = createSignal<LayoutDimensions>({
    width: 0,
    height: 0,
  })

  let containerRef: HTMLElement | null = null
  let resizeObserver: ResizeObserver | null = null
  let debounceTimer: ReturnType<typeof setTimeout> | null = null

  /**
   * Update dimensions from container
   */
  function updateDimensions(): void {
    if (!containerRef) return

    const rect = containerRef.getBoundingClientRect()
    setDimensions({
      width: rect.width,
      height: rect.height,
    })
  }

  /**
   * Debounced dimension update
   */
  function debouncedUpdate(): void {
    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }
    debounceTimer = setTimeout(() => {
      updateDimensions()
      debounceTimer = null
    }, debounceDelay)
  }

  /**
   * Initialize layout with container reference
   */
  function initLayout(container: HTMLElement): void {
    containerRef = container

    // Initial dimension calculation
    updateDimensions()

    // Set up resize observer
    resizeObserver = new ResizeObserver(() => {
      debouncedUpdate()
    })

    resizeObserver.observe(container)
  }

  /**
   * Force layout recalculation
   */
  function recalculate(): void {
    updateDimensions()
  }

  // Cleanup
  onCleanup(() => {
    if (resizeObserver) {
      resizeObserver.disconnect()
    }
    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }
  })

  // Compute layout using D3 partition
  const layout = createMemo(() => {
    const tree = treeData()
    const dims = dimensions()

    if (!tree || dims.width === 0 || dims.height === 0) {
      return null
    }

    // Convert to FrameNode format
    const frameTree = convertToFrameNode(tree)

    // Create D3 hierarchy
    const root = hierarchy<FrameNode>(frameTree, (d: FrameNode) => d.children)

    // Calculate sum for partition (equal width for siblings)
    root.sum(() => 1)

    // Calculate layout dimensions (accounting for padding)
    const layoutWidth = dims.width - padding * 2
    const layoutHeight = dims.height - padding * 2

    // Create partition layout
    // For icicle chart: x is horizontal position, y is vertical (depth)
    const partitionLayout = partition<FrameNode>()
      .size([layoutWidth, layoutHeight])
      .padding(gap)

    // Apply partition layout
    const partitioned = partitionLayout(root)

    // Adjust coordinates to account for padding
    partitioned.each((node: HierarchyRectangularNode<FrameNode>) => {
      if (node.x0 !== undefined) node.x0 += padding
      if (node.x1 !== undefined) node.x1 += padding
      if (node.y0 !== undefined) node.y0 += padding
      if (node.y1 !== undefined) node.y1 += padding
    })

    return partitioned
  })

  // Flatten nodes for iteration
  const nodes = createMemo(() => {
    const root = layout()
    if (!root) return []

    const flatNodes: HierarchyRectangularNode<FrameNode>[] = []

    root.each((node: HierarchyRectangularNode<FrameNode>) => {
      // Skip virtual root in rendering
      if (node.data.id !== "__virtual_root__") {
        flatNodes.push(node)
      }
    })

    return flatNodes
  })

  return {
    dimensions,
    layout,
    nodes,
    initLayout,
    recalculate,
  }
}

/**
 * Calculate the recommended height for the flame graph based on tree depth
 */
export function calculateRecommendedHeight(
  tree: D3HierarchyNode | null,
  minFrameHeight: number = FRAME_DIMENSIONS.minHeight,
  gap: number = FRAME_DIMENSIONS.gap,
  padding: number = 8
): number {
  if (!tree) return 200 // Default minimum height

  // Calculate max depth
  function getMaxDepth(node: D3HierarchyNode, depth: number = 0): number {
    if (node.id === "__virtual_root__") {
      if (node.children.length === 0) return 0
      return Math.max(...node.children.map((c) => getMaxDepth(c, 0)))
    }

    if (node.children.length === 0) {
      return depth
    }

    return Math.max(...node.children.map((c) => getMaxDepth(c, depth + 1)))
  }

  const maxDepth = getMaxDepth(tree)
  const levelCount = maxDepth + 1

  // Calculate height: levels * (frameHeight + gap) + padding
  return levelCount * (minFrameHeight + gap) + padding * 2
}

export default useLayout
