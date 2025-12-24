/**
 * useFlameEvents Hook
 * Phase 2.5: SSE event handling for flame graph real-time updates
 */

import { createSignal, createEffect, onCleanup, type Accessor } from "solid-js"
import { useSDK } from "@/context/sdk"
import { SSE_CONFIG } from "../constants"

/**
 * Connection status type
 */
export type ConnectionStatus = "connected" | "reconnecting" | "disconnected"

/**
 * Flame event types that trigger refresh
 */
export const FlameEventTypes = {
  // Session events that may indicate flame state changes
  SessionCreated: "session.created",
  SessionUpdated: "session.updated",
  MessageUpdated: "message.updated",
  // Custom flame events (for future use when plugin can emit)
  FrameCreated: "flame.frame.created",
  FrameUpdated: "flame.frame.updated",
  FrameCompleted: "flame.frame.completed",
  FrameActivated: "flame.frame.activated",
  FrameInvalidated: "flame.frame.invalidated",
  StateChanged: "flame.state.changed",
} as const

/**
 * Options for useFlameEvents hook
 */
export interface UseFlameEventsOptions {
  /** Callback to refresh flame state */
  onRefresh: () => Promise<void>
  /** Callback when connection status changes */
  onConnectionChange?: (status: ConnectionStatus) => void
  /** Debounce delay in milliseconds (default: 100ms) */
  debounceMs?: number
  /** Whether event listening is enabled */
  enabled?: boolean
}

/**
 * Return type for useFlameEvents hook
 */
export interface UseFlameEventsReturn {
  /** Current connection status */
  connectionStatus: Accessor<ConnectionStatus>
  /** Force reconnection attempt */
  reconnect: () => void
  /** Last event timestamp */
  lastEventTime: Accessor<number>
  /** Number of events received */
  eventCount: Accessor<number>
}

/**
 * Hook for managing SSE event subscriptions with debounced refresh
 */
export function useFlameEvents(options: UseFlameEventsOptions): UseFlameEventsReturn {
  const {
    onRefresh,
    onConnectionChange,
    debounceMs = 100,
    enabled = true,
  } = options

  const sdk = useSDK()

  // State
  const [connectionStatus, setConnectionStatus] = createSignal<ConnectionStatus>("disconnected")
  const [lastEventTime, setLastEventTime] = createSignal<number>(0)
  const [eventCount, setEventCount] = createSignal<number>(0)
  const [reconnectAttempts, setReconnectAttempts] = createSignal<number>(0)

  // Debounce state
  let debounceTimer: ReturnType<typeof setTimeout> | undefined
  let refreshPromise: Promise<void> | undefined
  let pendingRefresh = false

  /**
   * Debounced refresh that batches rapid events
   */
  async function debouncedRefresh(): Promise<void> {
    // If already refreshing, mark as pending
    if (refreshPromise) {
      pendingRefresh = true
      return
    }

    // Clear any existing debounce timer
    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }

    // Schedule debounced refresh
    debounceTimer = setTimeout(async () => {
      try {
        refreshPromise = onRefresh()
        await refreshPromise
      } finally {
        refreshPromise = undefined

        // If there was a pending refresh, do it now
        if (pendingRefresh) {
          pendingRefresh = false
          debouncedRefresh()
        }
      }
    }, debounceMs)
  }

  /**
   * Handle incoming event
   */
  function handleEvent(eventType: string): void {
    setLastEventTime(Date.now())
    setEventCount((c) => c + 1)

    // Update connection status on successful event
    if (connectionStatus() !== "connected") {
      setConnectionStatus("connected")
      setReconnectAttempts(0)
      onConnectionChange?.("connected")
    }

    // Trigger debounced refresh
    debouncedRefresh()
  }

  /**
   * Force reconnection
   */
  function reconnect(): void {
    setConnectionStatus("reconnecting")
    onConnectionChange?.("reconnecting")

    // The reconnection is handled by the SSE system automatically
    // We just trigger a refresh to re-establish state
    debouncedRefresh()
  }

  // Set up event listeners
  createEffect(() => {
    if (!enabled) {
      setConnectionStatus("disconnected")
      return
    }

    // Mark as connected initially (optimistic)
    setConnectionStatus("connected")
    onConnectionChange?.("connected")

    // Subscribe to session events that may indicate flame state changes
    const unsubscribers: (() => void)[] = []

    // Listen for message updates (most common signal of activity)
    const unsubMessage = sdk.event.on("message.updated", () => {
      handleEvent("message.updated")
    })
    if (unsubMessage) unsubscribers.push(unsubMessage)

    // Listen for session updates
    const unsubSession = sdk.event.on("session.updated", () => {
      handleEvent("session.updated")
    })
    if (unsubSession) unsubscribers.push(unsubSession)

    // Listen for part updates
    const unsubPart = sdk.event.on("message.part.updated", () => {
      handleEvent("message.part.updated")
    })
    if (unsubPart) unsubscribers.push(unsubPart)

    // Cleanup
    onCleanup(() => {
      if (debounceTimer) {
        clearTimeout(debounceTimer)
      }
      unsubscribers.forEach((unsub) => unsub())
    })
  })

  return {
    connectionStatus,
    reconnect,
    lastEventTime,
    eventCount,
  }
}

/**
 * Calculate reconnect delay with exponential backoff
 */
export function calculateReconnectDelay(attempts: number): number {
  const delay = SSE_CONFIG.initialReconnectDelay * Math.pow(SSE_CONFIG.backoffMultiplier, attempts)
  return Math.min(delay, SSE_CONFIG.maxReconnectDelay)
}

export default useFlameEvents
