/**
 * Flame Provider
 * Phase 2.5: SolidJS context provider with SSE real-time updates
 */

import {
  createContext,
  createSignal,
  createMemo,
  createEffect,
  onMount,
  onCleanup,
  useContext,
  type ParentComponent,
  type Accessor,
} from "solid-js"
import { createStore, produce } from "solid-js/store"
import type {
  FlameState,
  FlameContextValue,
  FlameActions,
  FrameMetadata,
  FrameStatus,
  D3HierarchyNode,
} from "./types"
import { EMPTY_FLAME_STATE } from "./constants"
import { fetchFlameState, validateFlameState, executeFlameAction } from "./utils/api"
import { buildHierarchy, getChildren, getSiblings, getAncestors } from "./utils/tree"
import { useFlameEvents, type ConnectionStatus } from "./hooks/useFlameEvents"
import { useSDK } from "@/context/sdk"

/**
 * Flame context for accessing state and actions
 */
const FlameContext = createContext<FlameContextValue>()

/**
 * Hook to access flame context
 * @throws Error if used outside of FlameProvider
 */
export function useFlame(): FlameContextValue {
  const context = useContext(FlameContext)
  if (!context) {
    throw new Error("useFlame must be used within a FlameProvider")
  }
  return context
}

/**
 * FlameProvider component - provides flame state and actions to children
 */
export const FlameProvider: ParentComponent = (props) => {
  const sdk = useSDK()

  // Core state
  const [state, setState] = createStore<FlameState>({
    ...EMPTY_FLAME_STATE,
    updatedAt: Date.now(),
  })

  // UI state
  const [loading, setLoading] = createSignal(true)
  const [error, setError] = createSignal<Error | null>(null)
  const [selectedFrameID, setSelectedFrameID] = createSignal<string | null>(null)
  const [focusedFrameID, setFocusedFrameID] = createSignal<string | null>(null)
  const [connectionStatus, setConnectionStatus] = createSignal<
    "connected" | "reconnecting" | "disconnected"
  >("disconnected")

  // Computed values
  const activeFrame: Accessor<FrameMetadata | null> = createMemo(() => {
    if (!state.activeFrameID) return null
    return state.frames[state.activeFrameID] || null
  })

  const selectedFrame: Accessor<FrameMetadata | null> = createMemo(() => {
    const id = selectedFrameID()
    if (!id) return null
    return state.frames[id] || null
  })

  const focusedFrame: Accessor<FrameMetadata | null> = createMemo(() => {
    const id = focusedFrameID()
    if (!id) return null
    return state.frames[id] || null
  })

  const treeData: Accessor<D3HierarchyNode | null> = createMemo(() => {
    return buildHierarchy(state.frames, state.rootFrameIDs)
  })

  const flatFrames: Accessor<FrameMetadata[]> = createMemo(() => {
    return Object.values(state.frames).sort(
      (a, b) => a.createdAt - b.createdAt
    )
  })

  /**
   * Refresh flame state from server
   */
  async function refresh(): Promise<void> {
    try {
      setLoading(true)
      setError(null)

      const data = await fetchFlameState(sdk.url, sdk.directory)
      const validatedState = validateFlameState(data)

      setState(
        produce((s) => {
          s.version = validatedState.version
          s.frames = validatedState.frames
          s.activeFrameID = validatedState.activeFrameID
          s.rootFrameIDs = validatedState.rootFrameIDs
          s.updatedAt = validatedState.updatedAt
        })
      )

      setConnectionStatus("connected")
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setError(error)
      setConnectionStatus("disconnected")
      console.error("Failed to fetch flame state:", error)
    } finally {
      setLoading(false)
    }
  }

  /**
   * Select a frame by ID (click again to deselect)
   */
  function selectFrame(id: string | null): void {
    if (id === selectedFrameID()) {
      // Click again to deselect
      setSelectedFrameID(null)
    } else {
      setSelectedFrameID(id)
      // Also focus the selected frame
      setFocusedFrameID(id)
    }
  }

  /**
   * Focus a frame by ID (for keyboard navigation)
   */
  function focusFrame(id: string | null): void {
    setFocusedFrameID(id)
  }

  /**
   * Navigate to parent frame
   */
  function navigateToParent(): void {
    const currentID = focusedFrameID() || selectedFrameID()
    if (!currentID) {
      // Focus first root if nothing focused
      if (state.rootFrameIDs.length > 0) {
        setFocusedFrameID(state.rootFrameIDs[0])
      }
      return
    }
    const current = state.frames[currentID]
    if (current?.parentSessionID) {
      setFocusedFrameID(current.parentSessionID)
    }
  }

  /**
   * Navigate to first child frame
   */
  function navigateToChild(): void {
    const currentID = focusedFrameID() || selectedFrameID()
    if (!currentID) {
      if (state.rootFrameIDs.length > 0) {
        setFocusedFrameID(state.rootFrameIDs[0])
      }
      return
    }
    const children = getChildren(state.frames, currentID)
    if (children.length > 0) {
      setFocusedFrameID(children[0].sessionID)
    }
  }

  /**
   * Navigate to previous sibling
   */
  function navigateToPrevSibling(): void {
    const currentID = focusedFrameID() || selectedFrameID()
    if (!currentID) {
      if (state.rootFrameIDs.length > 0) {
        setFocusedFrameID(state.rootFrameIDs[0])
      }
      return
    }
    const current = state.frames[currentID]
    if (!current) return

    // Get all siblings including self
    let siblings: FrameMetadata[]
    if (current.parentSessionID) {
      siblings = getChildren(state.frames, current.parentSessionID)
    } else {
      // Root level - siblings are other roots
      siblings = state.rootFrameIDs
        .map(id => state.frames[id])
        .filter(Boolean) as FrameMetadata[]
    }

    const currentIndex = siblings.findIndex(s => s.sessionID === currentID)
    if (currentIndex > 0) {
      setFocusedFrameID(siblings[currentIndex - 1].sessionID)
    }
  }

  /**
   * Navigate to next sibling
   */
  function navigateToNextSibling(): void {
    const currentID = focusedFrameID() || selectedFrameID()
    if (!currentID) {
      if (state.rootFrameIDs.length > 0) {
        setFocusedFrameID(state.rootFrameIDs[0])
      }
      return
    }
    const current = state.frames[currentID]
    if (!current) return

    // Get all siblings including self
    let siblings: FrameMetadata[]
    if (current.parentSessionID) {
      siblings = getChildren(state.frames, current.parentSessionID)
    } else {
      // Root level - siblings are other roots
      siblings = state.rootFrameIDs
        .map(id => state.frames[id])
        .filter(Boolean) as FrameMetadata[]
    }

    const currentIndex = siblings.findIndex(s => s.sessionID === currentID)
    if (currentIndex < siblings.length - 1) {
      setFocusedFrameID(siblings[currentIndex + 1].sessionID)
    }
  }

  /**
   * Select the currently focused frame
   */
  function selectFocused(): void {
    const focused = focusedFrameID()
    if (focused) {
      setSelectedFrameID(focused)
    }
  }

  /**
   * Deselect current frame
   */
  function deselect(): void {
    setSelectedFrameID(null)
    setFocusedFrameID(null)
  }

  /**
   * Helper to execute a flame tool action with optimistic updates
   */
  async function executeAction(
    toolName: string,
    args: Record<string, unknown>,
    optimisticUpdate?: (state: FlameState) => void
  ): Promise<void> {
    // Apply optimistic update if provided
    if (optimisticUpdate) {
      setState(produce(optimisticUpdate))
    }

    try {
      await executeFlameAction(sdk.url, sdk.directory, toolName, args)
      // Refresh to get the actual server state
      await refresh()
    } catch (err) {
      // Rollback on error by refreshing
      console.error(`Flame action ${toolName} failed:`, err)
      await refresh()
      throw err
    }
  }

  // Full action implementations for Phase 2.4
  const actions: FlameActions = {
    refresh,
    selectFrame,
    focusFrame,
    navigateToParent,
    navigateToChild,
    navigateToPrevSibling,
    navigateToNextSibling,
    selectFocused,
    deselect,

    /**
     * Push a new child frame (creates and activates immediately)
     */
    async pushFrame(goal: string, parentID?: string): Promise<void> {
      const parent = parentID || state.activeFrameID
      await executeAction("push", {
        goal,
        ...(parent ? { parentSessionID: parent } : {}),
      })
    },

    /**
     * Pop/complete the active frame
     */
    async popFrame(status: FrameStatus, summary?: string): Promise<void> {
      await executeAction("pop", {
        status,
        ...(summary ? { summary } : {}),
      })
    },

    /**
     * Plan a frame for later execution (creates with 'planned' status)
     */
    async planFrame(goal: string, parentID?: string): Promise<void> {
      const parent = parentID || state.activeFrameID
      await executeAction("plan", {
        goal,
        ...(parent ? { parentSessionID: parent } : {}),
      })
    },

    /**
     * Plan multiple children at once
     */
    async planChildren(parentID: string, goals: string[]): Promise<void> {
      await executeAction("plan_children", {
        parentSessionID: parentID,
        goals,
      })
    },

    /**
     * Activate a planned frame (change from 'planned' to 'in_progress')
     */
    async activateFrame(id: string): Promise<void> {
      // Optimistic update: mark as in_progress
      await executeAction(
        "activate",
        { sessionID: id },
        (s) => {
          if (s.frames[id]) {
            s.frames[id].status = "in_progress"
            s.activeFrameID = id
          }
        }
      )
    },

    /**
     * Invalidate a frame with reason (cascades to children)
     */
    async invalidateFrame(id: string, reason: string): Promise<void> {
      // Optimistic update: mark frame as invalidated
      await executeAction(
        "invalidate",
        { sessionID: id, reason },
        (s) => {
          if (s.frames[id]) {
            s.frames[id].status = "invalidated"
            s.frames[id].invalidationReason = reason
            s.frames[id].invalidatedAt = Date.now()
          }
        }
      )
    },

    /**
     * Update a frame's goal
     */
    async setGoal(id: string, goal: string): Promise<void> {
      // Optimistic update: update goal immediately
      await executeAction(
        "set_goal",
        { sessionID: id, goal },
        (s) => {
          if (s.frames[id]) {
            s.frames[id].goal = goal
            s.frames[id].updatedAt = Date.now()
          }
        }
      )
    },

    /**
     * Add an artifact to a frame
     */
    async addArtifact(id: string, artifact: string): Promise<void> {
      // Optimistic update: add artifact to array
      await executeAction(
        "add_artifact",
        { sessionID: id, artifact },
        (s) => {
          if (s.frames[id] && !s.frames[id].artifacts.includes(artifact)) {
            s.frames[id].artifacts.push(artifact)
            s.frames[id].updatedAt = Date.now()
          }
        }
      )
    },

    /**
     * Add a decision to a frame
     */
    async addDecision(id: string, decision: string): Promise<void> {
      // Optimistic update: add decision to array
      await executeAction(
        "add_decision",
        { sessionID: id, decision },
        (s) => {
          if (s.frames[id]) {
            s.frames[id].decisions.push(decision)
            s.frames[id].updatedAt = Date.now()
          }
        }
      )
    },

    /**
     * Navigate to a frame's session in the main app
     */
    navigateToFrame(id: string): void {
      // Navigate to the session page for this frame
      // The frame's sessionID corresponds to an OpenCode session
      window.location.href = `/session/${id}`
    },
  }

  // Phase 2.5: SSE event handling for real-time updates
  const flameEvents = useFlameEvents({
    onRefresh: refresh,
    onConnectionChange: (status) => {
      setConnectionStatus(status)
    },
    debounceMs: 100,
    enabled: true,
  })

  // Sync connection status from events hook
  createEffect(() => {
    const status = flameEvents.connectionStatus()
    setConnectionStatus(status)
  })

  // Context value
  const contextValue: FlameContextValue = {
    state,
    loading,
    error,
    selectedFrameID,
    focusedFrameID,
    connectionStatus,
    activeFrame,
    selectedFrame,
    focusedFrame,
    treeData,
    flatFrames,
    actions,
  }

  // Fetch state on mount
  onMount(() => {
    refresh()
  })

  // Phase 2.5: Use SSE events with fallback polling
  // Reduced poll interval since SSE handles most updates
  let pollInterval: ReturnType<typeof setInterval> | undefined

  onMount(() => {
    // Fallback poll every 30 seconds (SSE handles most updates)
    pollInterval = setInterval(() => {
      // Only poll if we haven't received events recently
      const lastEvent = flameEvents.lastEventTime()
      const timeSinceLastEvent = Date.now() - lastEvent

      // Poll if no events in the last 15 seconds
      if (timeSinceLastEvent > 15000 || lastEvent === 0) {
        refresh()
      }
    }, 30000)
  })

  onCleanup(() => {
    if (pollInterval) {
      clearInterval(pollInterval)
    }
  })

  return (
    <FlameContext.Provider value={contextValue}>
      {props.children}
    </FlameContext.Provider>
  )
}

export default FlameProvider
