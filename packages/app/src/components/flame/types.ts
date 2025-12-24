/**
 * Flame Graph UI Types
 * Phase 2.1: TypeScript interfaces matching Phase 1 plugin state structure
 */

/**
 * Frame status - matches Phase 1 plugin FrameStatus type
 */
export type FrameStatus =
  | "planned"
  | "in_progress"
  | "completed"
  | "failed"
  | "blocked"
  | "invalidated"

/**
 * Frame metadata - matches Phase 1 plugin FrameMetadata interface
 */
export interface FrameMetadata {
  /** The session ID this frame corresponds to */
  sessionID: string
  /** Parent frame's session ID (undefined for root) */
  parentSessionID?: string
  /** Current status of the frame */
  status: FrameStatus
  /** Goal/purpose of this frame */
  goal: string
  /** When the frame was created */
  createdAt: number
  /** When the frame was last updated */
  updatedAt: number
  /** Artifacts produced by this frame (file paths, etc) */
  artifacts: string[]
  /** Key decisions made in this frame */
  decisions: string[]
  /** Compaction summary when frame completes */
  compactionSummary?: string
  /** Path to full log file (when exported) */
  logPath?: string
  /** Reason for invalidation (if status is 'invalidated') */
  invalidationReason?: string
  /** When the frame was invalidated */
  invalidatedAt?: number
  /** IDs of planned child frames (for planning ahead) */
  plannedChildren?: string[]
}

/**
 * Complete flame state - matches Phase 1 plugin FlameState interface
 */
export interface FlameState {
  /** Version for future migrations */
  version: number
  /** Map of sessionID -> FrameMetadata */
  frames: Record<string, FrameMetadata>
  /** Currently active frame (session ID) */
  activeFrameID?: string
  /** Root frame IDs (frames with no parent) */
  rootFrameIDs: string[]
  /** Last update timestamp */
  updatedAt: number
}

/**
 * D3 hierarchy node structure for tree visualization
 */
export interface D3HierarchyNode {
  /** Session ID */
  id: string
  /** Frame metadata */
  data: FrameMetadata
  /** Child nodes */
  children: D3HierarchyNode[]
  /** Parent node (null for root) */
  parent: D3HierarchyNode | null
  /** Depth in tree (0 for root) */
  depth: number
  /** Height of subtree (0 for leaves) */
  height: number
  /** Layout coordinates (set by D3 partition) */
  x0?: number
  y0?: number
  x1?: number
  y1?: number
}

/**
 * Flame context actions interface
 */
export interface FlameActions {
  /** Refresh state from server */
  refresh: () => Promise<void>
  /** Select a frame by ID (click again to deselect) */
  selectFrame: (id: string | null) => void
  /** Focus a frame by ID (for keyboard navigation) */
  focusFrame: (id: string | null) => void
  /** Navigate to parent frame */
  navigateToParent: () => void
  /** Navigate to first child frame */
  navigateToChild: () => void
  /** Navigate to previous sibling */
  navigateToPrevSibling: () => void
  /** Navigate to next sibling */
  navigateToNextSibling: () => void
  /** Select the currently focused frame */
  selectFocused: () => void
  /** Deselect current frame and clear focus */
  deselect: () => void
  /** Push a new child frame */
  pushFrame: (goal: string, parentID?: string) => Promise<void>
  /** Pop/complete a frame */
  popFrame: (status: FrameStatus, summary?: string) => Promise<void>
  /** Plan a frame for later execution */
  planFrame: (goal: string, parentID?: string) => Promise<void>
  /** Plan multiple children at once */
  planChildren: (parentID: string, goals: string[]) => Promise<void>
  /** Activate a planned frame */
  activateFrame: (id: string) => Promise<void>
  /** Invalidate a frame with reason */
  invalidateFrame: (id: string, reason: string) => Promise<void>
  /** Update frame goal */
  setGoal: (id: string, goal: string) => Promise<void>
  /** Add artifact to frame */
  addArtifact: (id: string, artifact: string) => Promise<void>
  /** Add decision to frame */
  addDecision: (id: string, decision: string) => Promise<void>
  /** Navigate to a frame's session */
  navigateToFrame: (id: string) => void
}

/**
 * Flame context value provided by FlameProvider
 */
export interface FlameContextValue {
  /** Current state */
  state: FlameState
  /** Loading indicator */
  loading: () => boolean
  /** Error state */
  error: () => Error | null
  /** Currently selected frame ID */
  selectedFrameID: () => string | null
  /** Currently focused frame ID (for keyboard navigation) */
  focusedFrameID: () => string | null
  /** Connection status for SSE */
  connectionStatus: () => "connected" | "reconnecting" | "disconnected"
  /** Active frame (computed from state) */
  activeFrame: () => FrameMetadata | null
  /** Selected frame (computed from state) */
  selectedFrame: () => FrameMetadata | null
  /** Focused frame (computed from state) */
  focusedFrame: () => FrameMetadata | null
  /** Tree data for D3 visualization */
  treeData: () => D3HierarchyNode | null
  /** Flat list of all frames */
  flatFrames: () => FrameMetadata[]
  /** Actions for manipulating state */
  actions: FlameActions
}
