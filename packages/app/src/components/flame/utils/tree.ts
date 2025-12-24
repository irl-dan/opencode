/**
 * Tree Computation Utilities
 * Phase 2.1: Hierarchy building and traversal for flame graph visualization
 */

import type { FrameMetadata, D3HierarchyNode, FlameState } from "../types"

/**
 * Build a D3-compatible hierarchy from flat frame records.
 * Returns null if there are no root frames.
 *
 * @param frames - Record of sessionID to FrameMetadata
 * @param rootFrameIDs - Array of root frame IDs
 * @returns D3HierarchyNode or null if empty
 */
export function buildHierarchy(
  frames: Record<string, FrameMetadata>,
  rootFrameIDs: string[]
): D3HierarchyNode | null {
  if (rootFrameIDs.length === 0 || Object.keys(frames).length === 0) {
    return null
  }

  // Build a virtual root if there are multiple root frames
  if (rootFrameIDs.length > 1) {
    const virtualRoot: D3HierarchyNode = {
      id: "__virtual_root__",
      data: {
        sessionID: "__virtual_root__",
        status: "in_progress",
        goal: "Root",
        createdAt: Date.now(),
        updatedAt: Date.now(),
        artifacts: [],
        decisions: [],
      },
      children: [],
      parent: null,
      depth: 0,
      height: 0,
    }

    // Build each root tree and attach to virtual root
    for (const rootID of rootFrameIDs) {
      const frame = frames[rootID]
      if (frame) {
        const node = buildNodeRecursive(frame, frames, virtualRoot, 1)
        virtualRoot.children.push(node)
      }
    }

    // Calculate height
    virtualRoot.height = calculateHeight(virtualRoot)

    return virtualRoot
  }

  // Single root - build tree normally
  const rootID = rootFrameIDs[0]
  const rootFrame = frames[rootID]
  if (!rootFrame) {
    return null
  }

  const rootNode = buildNodeRecursive(rootFrame, frames, null, 0)
  return rootNode
}

/**
 * Recursively build a node and its children.
 */
function buildNodeRecursive(
  frame: FrameMetadata,
  frames: Record<string, FrameMetadata>,
  parent: D3HierarchyNode | null,
  depth: number
): D3HierarchyNode {
  const node: D3HierarchyNode = {
    id: frame.sessionID,
    data: frame,
    children: [],
    parent,
    depth,
    height: 0,
  }

  // Find and build children
  const childFrames = Object.values(frames).filter(
    (f) => f.parentSessionID === frame.sessionID
  )

  // Sort children by createdAt for consistent ordering
  childFrames.sort((a, b) => a.createdAt - b.createdAt)

  for (const childFrame of childFrames) {
    const childNode = buildNodeRecursive(childFrame, frames, node, depth + 1)
    node.children.push(childNode)
  }

  // Calculate height (max depth of descendants)
  node.height = calculateHeight(node)

  return node
}

/**
 * Calculate the height of a node (max distance to any leaf).
 */
function calculateHeight(node: D3HierarchyNode): number {
  if (node.children.length === 0) {
    return 0
  }
  return 1 + Math.max(...node.children.map((c) => c.height))
}

/**
 * Get ancestors of a frame (from immediate parent to root).
 *
 * @param frames - Record of sessionID to FrameMetadata
 * @param frameID - ID of the frame to get ancestors for
 * @returns Array of ancestor frames, starting with immediate parent
 */
export function getAncestors(
  frames: Record<string, FrameMetadata>,
  frameID: string
): FrameMetadata[] {
  const ancestors: FrameMetadata[] = []
  let current = frames[frameID]

  while (current?.parentSessionID) {
    const parent = frames[current.parentSessionID]
    if (parent) {
      ancestors.push(parent)
      current = parent
    } else {
      break
    }
  }

  return ancestors
}

/**
 * Get direct children of a frame.
 *
 * @param frames - Record of sessionID to FrameMetadata
 * @param frameID - ID of the parent frame
 * @returns Array of child frames
 */
export function getChildren(
  frames: Record<string, FrameMetadata>,
  frameID: string
): FrameMetadata[] {
  return Object.values(frames)
    .filter((f) => f.parentSessionID === frameID)
    .sort((a, b) => a.createdAt - b.createdAt)
}

/**
 * Get all siblings of a frame (excluding the frame itself).
 *
 * @param frames - Record of sessionID to FrameMetadata
 * @param frameID - ID of the frame
 * @returns Array of sibling frames
 */
export function getSiblings(
  frames: Record<string, FrameMetadata>,
  frameID: string
): FrameMetadata[] {
  const frame = frames[frameID]
  if (!frame) return []

  return Object.values(frames)
    .filter(
      (f) =>
        f.parentSessionID === frame.parentSessionID &&
        f.sessionID !== frameID
    )
    .sort((a, b) => a.createdAt - b.createdAt)
}

/**
 * Get all descendants of a frame (children, grandchildren, etc.).
 *
 * @param frames - Record of sessionID to FrameMetadata
 * @param frameID - ID of the parent frame
 * @returns Array of all descendant frames
 */
export function getDescendants(
  frames: Record<string, FrameMetadata>,
  frameID: string
): FrameMetadata[] {
  const descendants: FrameMetadata[] = []
  const stack = getChildren(frames, frameID)

  while (stack.length > 0) {
    const current = stack.pop()!
    descendants.push(current)
    stack.push(...getChildren(frames, current.sessionID))
  }

  return descendants
}

/**
 * Find the path from root to a specific frame.
 *
 * @param frames - Record of sessionID to FrameMetadata
 * @param frameID - ID of the target frame
 * @returns Array of frames from root to target (inclusive)
 */
export function getPathToFrame(
  frames: Record<string, FrameMetadata>,
  frameID: string
): FrameMetadata[] {
  const ancestors = getAncestors(frames, frameID)
  const frame = frames[frameID]

  if (!frame) return []

  // Reverse ancestors (they start from parent) and add the frame itself
  return [...ancestors.reverse(), frame]
}

/**
 * Count total frames and frames by status.
 */
export function countFrames(frames: Record<string, FrameMetadata>): {
  total: number
  byStatus: Record<string, number>
} {
  const byStatus: Record<string, number> = {}

  for (const frame of Object.values(frames)) {
    byStatus[frame.status] = (byStatus[frame.status] || 0) + 1
  }

  return {
    total: Object.keys(frames).length,
    byStatus,
  }
}

/**
 * Find frames matching a search query (searches goal text).
 */
export function searchFrames(
  frames: Record<string, FrameMetadata>,
  query: string
): FrameMetadata[] {
  const lowerQuery = query.toLowerCase()

  return Object.values(frames).filter((frame) =>
    frame.goal.toLowerCase().includes(lowerQuery)
  )
}

/**
 * Calculate the maximum depth of the frame tree.
 */
export function getMaxDepth(state: FlameState): number {
  let maxDepth = 0

  function calculateDepth(frameID: string, currentDepth: number): void {
    maxDepth = Math.max(maxDepth, currentDepth)
    const children = getChildren(state.frames, frameID)
    for (const child of children) {
      calculateDepth(child.sessionID, currentDepth + 1)
    }
  }

  for (const rootID of state.rootFrameIDs) {
    calculateDepth(rootID, 0)
  }

  return maxDepth
}
