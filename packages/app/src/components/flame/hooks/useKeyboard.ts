/**
 * useKeyboard Hook
 * Phase 2.3: Keyboard navigation and shortcuts for flame graph
 */

import { onMount, onCleanup, createSignal, type Accessor } from "solid-js"
import { useCommand } from "@/context/command"
import type { FlameActions } from "../types"

/**
 * Keyboard navigation options
 */
export interface UseKeyboardOptions {
  /** Whether keyboard navigation is enabled */
  enabled?: boolean
  /** Flame actions for navigation */
  actions: FlameActions
  /** Whether the flame panel is currently focused/visible */
  panelVisible?: Accessor<boolean>
  /** Callback when panel toggle is requested */
  onTogglePanel?: () => void
  /** Callback when push frame is requested */
  onPushFrame?: () => void
  /** Callback when pop frame is requested */
  onPopFrame?: () => void
}

/**
 * Keyboard navigation return type
 */
export interface UseKeyboardReturn {
  /** Whether keyboard navigation is active */
  isActive: Accessor<boolean>
  /** Enable keyboard navigation */
  enable: () => void
  /** Disable keyboard navigation */
  disable: () => void
}

/**
 * Hook for managing keyboard navigation in the flame graph
 */
export function useKeyboard(options: UseKeyboardOptions): UseKeyboardReturn {
  const {
    enabled = true,
    actions,
    panelVisible,
    onTogglePanel,
    onPushFrame,
    onPopFrame,
  } = options

  const [isActive, setIsActive] = createSignal(enabled)

  // Try to use command system if available
  let command: ReturnType<typeof useCommand> | null = null
  try {
    command = useCommand()
  } catch {
    // Command context not available, use fallback
  }

  /**
   * Register commands with the command system
   */
  if (command) {
    command.register(() => [
      {
        id: "flame.toggle",
        title: "Toggle Flame Graph",
        description: "Show or hide the flame graph panel",
        category: "Flame Graph",
        keybind: "mod+shift+f",
        slash: "flame",
        onSelect: () => onTogglePanel?.(),
      },
      {
        id: "flame.push",
        title: "Push Frame",
        description: "Create a new child frame",
        category: "Flame Graph",
        keybind: "mod+enter",
        disabled: !panelVisible?.(),
        onSelect: () => onPushFrame?.(),
      },
      {
        id: "flame.pop",
        title: "Complete Frame",
        description: "Complete or pop the current frame",
        category: "Flame Graph",
        keybind: "mod+backspace",
        disabled: !panelVisible?.(),
        onSelect: () => onPopFrame?.(),
      },
    ])
  }

  /**
   * Handle arrow key navigation
   */
  function handleKeyDown(event: KeyboardEvent) {
    if (!isActive()) return
    if (!panelVisible?.()) return

    // Skip if in input, textarea, or contenteditable
    const target = event.target as HTMLElement
    if (
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable
    ) {
      return
    }

    // Arrow key navigation
    switch (event.key) {
      case "ArrowUp":
        event.preventDefault()
        actions.navigateToParent()
        break

      case "ArrowDown":
        event.preventDefault()
        actions.navigateToChild()
        break

      case "ArrowLeft":
        event.preventDefault()
        actions.navigateToPrevSibling()
        break

      case "ArrowRight":
        event.preventDefault()
        actions.navigateToNextSibling()
        break

      case "Enter":
        // Only handle if no modifiers (mod+enter is for push)
        if (!event.metaKey && !event.ctrlKey && !event.shiftKey) {
          event.preventDefault()
          actions.selectFocused()
        }
        break

      case "Escape":
        event.preventDefault()
        actions.deselect()
        break

      case " ": // Space
        // Alternative to Enter for selection
        if (!event.metaKey && !event.ctrlKey) {
          event.preventDefault()
          actions.selectFocused()
        }
        break
    }
  }

  // Register keyboard listener
  onMount(() => {
    document.addEventListener("keydown", handleKeyDown)
  })

  onCleanup(() => {
    document.removeEventListener("keydown", handleKeyDown)
  })

  function enable() {
    setIsActive(true)
  }

  function disable() {
    setIsActive(false)
  }

  return {
    isActive,
    enable,
    disable,
  }
}

export default useKeyboard
