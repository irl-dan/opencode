/**
 * Flame API Client
 * Phase 2.1: Functions for communicating with the flame state endpoint
 */

import type { FlameState } from "../types"
import { EMPTY_FLAME_STATE } from "../constants"

/**
 * Fetch flame state from the server.
 *
 * @param baseUrl - Base URL of the OpenCode server
 * @param directory - Project directory path
 * @returns FlameState object
 */
export async function fetchFlameState(
  baseUrl: string,
  directory: string
): Promise<FlameState> {
  const url = new URL("/flame/state", baseUrl)
  url.searchParams.set("directory", directory)

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch flame state: ${response.status} ${response.statusText}`)
  }

  const data = await response.json()
  return data as FlameState
}

/**
 * Create a flame state fetcher with pre-configured URL and directory.
 *
 * @param baseUrl - Base URL of the OpenCode server
 * @param directory - Project directory path
 * @returns Function that fetches flame state
 */
export function createFlameStateFetcher(
  baseUrl: string,
  directory: string
): () => Promise<FlameState> {
  return () => fetchFlameState(baseUrl, directory)
}

/**
 * Validate that a response object is a valid FlameState.
 * Returns a default empty state if validation fails.
 *
 * @param data - Response data to validate
 * @returns Validated FlameState
 */
export function validateFlameState(data: unknown): FlameState {
  if (!data || typeof data !== "object") {
    console.warn("Invalid flame state: not an object")
    return { ...EMPTY_FLAME_STATE, updatedAt: Date.now() }
  }

  const state = data as Record<string, unknown>

  // Check required fields
  if (typeof state.version !== "number") {
    console.warn("Invalid flame state: missing version")
    return { ...EMPTY_FLAME_STATE, updatedAt: Date.now() }
  }

  if (!state.frames || typeof state.frames !== "object") {
    console.warn("Invalid flame state: missing frames")
    return { ...EMPTY_FLAME_STATE, updatedAt: Date.now() }
  }

  if (!Array.isArray(state.rootFrameIDs)) {
    console.warn("Invalid flame state: missing rootFrameIDs")
    return { ...EMPTY_FLAME_STATE, updatedAt: Date.now() }
  }

  if (typeof state.updatedAt !== "number") {
    console.warn("Invalid flame state: missing updatedAt")
    return { ...EMPTY_FLAME_STATE, updatedAt: Date.now() }
  }

  return state as unknown as FlameState
}

/**
 * Response type from flame tool execution
 */
export interface FlameToolResult {
  success: boolean
  result?: string
  error?: string
}

/**
 * Execute a flame tool via the /flame/tool endpoint.
 *
 * @param baseUrl - Base URL of the OpenCode server
 * @param directory - Project directory path
 * @param toolName - Name of the tool (e.g., "push", "pop")
 * @param args - Tool arguments
 * @returns Tool result
 */
export async function executeFlameAction(
  baseUrl: string,
  directory: string,
  toolName: string,
  args: Record<string, unknown>
): Promise<FlameToolResult> {
  const url = new URL("/flame/tool", baseUrl)
  url.searchParams.set("directory", directory)

  const response = await fetch(url.toString(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tool: toolName,
      args,
    }),
  })

  const data = await response.json() as FlameToolResult

  if (!response.ok || !data.success) {
    throw new Error(data.error || `Failed to execute flame action: ${response.status}`)
  }

  return data
}

/**
 * Create a bound flame action executor with pre-configured URL and directory.
 *
 * @param baseUrl - Base URL of the OpenCode server
 * @param directory - Project directory path
 * @returns Function that executes flame actions
 */
export function createFlameActionExecutor(
  baseUrl: string,
  directory: string
): (toolName: string, args: Record<string, unknown>) => Promise<FlameToolResult> {
  return (toolName, args) => executeFlameAction(baseUrl, directory, toolName, args)
}
