/**
 * Flame Graph UI Constants
 * Phase 2.0/2.1: Color schemes, dimensions, and configuration
 */

import type { FrameStatus } from "./types"

/**
 * Status colors per IMPLEMENTATION-PLAN.md specification
 */
export const STATUS_COLORS: Record<FrameStatus, string> = {
  planned: "#9CA3AF", // gray-400
  in_progress: "#3B82F6", // blue-500
  completed: "#22C55E", // green-500
  failed: "#EF4444", // red-500
  blocked: "#F59E0B", // amber-500
  invalidated: "#6B7280", // gray-500
}

/**
 * Status opacity (invalidated frames are dimmed)
 */
export const STATUS_OPACITY: Record<FrameStatus, number> = {
  planned: 1,
  in_progress: 1,
  completed: 1,
  failed: 1,
  blocked: 1,
  invalidated: 0.5,
}

/**
 * Status icons for legend and display
 */
export const STATUS_ICONS: Record<FrameStatus, string> = {
  planned: "[P]",
  in_progress: "[*]",
  completed: "[+]",
  failed: "[X]",
  blocked: "[!]",
  invalidated: "[-]",
}

/**
 * Status labels for display
 */
export const STATUS_LABELS: Record<FrameStatus, string> = {
  planned: "Planned",
  in_progress: "In Progress",
  completed: "Completed",
  failed: "Failed",
  blocked: "Blocked",
  invalidated: "Invalidated",
}

/**
 * Panel dimensions
 */
export const PANEL_DIMENSIONS = {
  /** Default panel width */
  defaultWidth: 320,
  /** Minimum panel width */
  minWidth: 240,
  /** Maximum panel width (as percentage of viewport) */
  maxWidthPercent: 0.4,
}

/**
 * Frame rectangle dimensions
 */
export const FRAME_DIMENSIONS = {
  /** Minimum frame height in pixels */
  minHeight: 24,
  /** Padding inside frames */
  padding: 4,
  /** Gap between frames */
  gap: 2,
  /** Minimum width to show label */
  minLabelWidth: 40,
  /** Border radius */
  borderRadius: 4,
  /** Border width for selected frame */
  selectedBorderWidth: 2,
  /** Border width for active frame */
  activeBorderWidth: 2,
}

/**
 * Animation durations in milliseconds
 */
export const ANIMATION_DURATIONS = {
  /** Status change transition */
  statusChange: 300,
  /** Layout transition */
  layout: 300,
  /** Zoom transition */
  zoom: 200,
  /** Hover transition */
  hover: 150,
}

/**
 * Zoom configuration
 */
export const ZOOM_CONFIG = {
  /** Minimum zoom scale */
  minScale: 0.5,
  /** Maximum zoom scale */
  maxScale: 4,
  /** Default zoom scale */
  defaultScale: 1,
  /** Zoom step for buttons */
  zoomStep: 0.25,
}

/**
 * Context cache configuration
 */
export const CACHE_CONFIG = {
  /** Cache TTL in milliseconds */
  ttl: 30000, // 30 seconds
  /** Maximum cache entries */
  maxEntries: 50,
}

/**
 * SSE connection configuration
 */
export const SSE_CONFIG = {
  /** Initial reconnection delay in milliseconds */
  initialReconnectDelay: 1000,
  /** Maximum reconnection delay in milliseconds */
  maxReconnectDelay: 30000,
  /** Reconnection backoff multiplier */
  backoffMultiplier: 2,
}

/**
 * Empty state for initialization
 */
export const EMPTY_FLAME_STATE: {
  version: number
  frames: Record<string, never>
  activeFrameID: undefined
  rootFrameIDs: string[]
  updatedAt: number
} = {
  version: 1,
  frames: {},
  activeFrameID: undefined,
  rootFrameIDs: [],
  updatedAt: Date.now(),
}
