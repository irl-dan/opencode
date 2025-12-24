/**
 * useAnimation Hook
 * Phase 2.5: Animation utilities for flame graph transitions
 */

import { createSignal, createEffect, onCleanup, type Accessor } from "solid-js"
import { ANIMATION_DURATIONS } from "../constants"
import type { FrameStatus } from "../types"

/**
 * Animation state for a frame
 */
export interface FrameAnimationState {
  /** Whether the frame is animating */
  isAnimating: boolean
  /** Current animation type */
  animationType: AnimationType | null
  /** Animation progress (0-1) */
  progress: number
  /** CSS class to apply */
  cssClass: string
}

/**
 * Animation types
 */
export type AnimationType =
  | "create"
  | "update"
  | "complete"
  | "invalidate"
  | "activate"
  | "pulse"

/**
 * Animation configuration
 */
export interface AnimationConfig {
  /** Duration in milliseconds */
  duration: number
  /** CSS easing function */
  easing: string
  /** CSS class to apply */
  cssClass: string
}

/**
 * Animation configurations by type
 */
export const ANIMATION_CONFIGS: Record<AnimationType, AnimationConfig> = {
  create: {
    duration: ANIMATION_DURATIONS.statusChange,
    easing: "ease-out",
    cssClass: "flame-anim-create",
  },
  update: {
    duration: ANIMATION_DURATIONS.statusChange,
    easing: "ease-in-out",
    cssClass: "flame-anim-update",
  },
  complete: {
    duration: ANIMATION_DURATIONS.statusChange,
    easing: "ease-out",
    cssClass: "flame-anim-complete",
  },
  invalidate: {
    duration: ANIMATION_DURATIONS.statusChange * 1.5,
    easing: "ease-in-out",
    cssClass: "flame-anim-invalidate",
  },
  activate: {
    duration: ANIMATION_DURATIONS.statusChange,
    easing: "ease-out",
    cssClass: "flame-anim-activate",
  },
  pulse: {
    duration: 2000,
    easing: "ease-in-out",
    cssClass: "frame-rect-pulse",
  },
}

/**
 * Options for useAnimation hook
 */
export interface UseAnimationOptions {
  /** Frame ID to track */
  frameId: string
  /** Current frame status */
  status: Accessor<FrameStatus>
  /** Whether the frame is newly created */
  isNew?: boolean
  /** Whether to respect reduced motion preference */
  respectReducedMotion?: boolean
}

/**
 * Return type for useAnimation hook
 */
export interface UseAnimationReturn {
  /** Current animation state */
  animationState: Accessor<FrameAnimationState>
  /** Trigger a specific animation */
  triggerAnimation: (type: AnimationType) => void
  /** Stop current animation */
  stopAnimation: () => void
  /** CSS classes to apply */
  cssClasses: Accessor<string>
}

/**
 * Hook for managing frame animations
 */
export function useAnimation(options: UseAnimationOptions): UseAnimationReturn {
  const { frameId, status, isNew = false, respectReducedMotion = true } = options

  // Check for reduced motion preference
  const prefersReducedMotion = respectReducedMotion &&
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

  // State
  const [animationState, setAnimationState] = createSignal<FrameAnimationState>({
    isAnimating: false,
    animationType: null,
    progress: 0,
    cssClass: "",
  })

  // Track previous status for change detection
  let previousStatus: FrameStatus | null = null
  let animationTimer: ReturnType<typeof setTimeout> | undefined
  let rafId: number | undefined

  /**
   * Trigger an animation
   */
  function triggerAnimation(type: AnimationType): void {
    if (prefersReducedMotion && type !== "pulse") {
      return
    }

    const config = ANIMATION_CONFIGS[type]

    // Clear any existing animation
    stopAnimation()

    // Start animation
    setAnimationState({
      isAnimating: true,
      animationType: type,
      progress: 0,
      cssClass: config.cssClass,
    })

    // Track progress with requestAnimationFrame for smooth animation
    const startTime = performance.now()

    function updateProgress(): void {
      const elapsed = performance.now() - startTime
      const progress = Math.min(elapsed / config.duration, 1)

      setAnimationState((prev) => ({
        ...prev,
        progress,
      }))

      if (progress < 1) {
        rafId = requestAnimationFrame(updateProgress)
      } else {
        // Animation complete
        setAnimationState({
          isAnimating: false,
          animationType: null,
          progress: 1,
          cssClass: "",
        })
      }
    }

    rafId = requestAnimationFrame(updateProgress)
  }

  /**
   * Stop current animation
   */
  function stopAnimation(): void {
    if (animationTimer) {
      clearTimeout(animationTimer)
      animationTimer = undefined
    }
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = undefined
    }
    setAnimationState({
      isAnimating: false,
      animationType: null,
      progress: 0,
      cssClass: "",
    })
  }

  /**
   * Get CSS classes to apply
   */
  const cssClasses: Accessor<string> = () => {
    const state = animationState()
    const classes: string[] = []

    if (state.isAnimating && state.cssClass) {
      classes.push(state.cssClass)
    }

    return classes.join(" ")
  }

  // Trigger create animation for new frames
  createEffect(() => {
    if (isNew) {
      triggerAnimation("create")
    }
  })

  // Watch for status changes to trigger appropriate animations
  createEffect(() => {
    const currentStatus = status()

    if (previousStatus !== null && previousStatus !== currentStatus) {
      // Status changed - determine animation type
      if (currentStatus === "completed") {
        triggerAnimation("complete")
      } else if (currentStatus === "invalidated") {
        triggerAnimation("invalidate")
      } else if (currentStatus === "in_progress" && previousStatus === "planned") {
        triggerAnimation("activate")
      } else {
        triggerAnimation("update")
      }
    }

    previousStatus = currentStatus
  })

  // Cleanup on unmount
  onCleanup(() => {
    stopAnimation()
  })

  return {
    animationState,
    triggerAnimation,
    stopAnimation,
    cssClasses,
  }
}

/**
 * Animation manager for coordinating multiple frame animations
 */
export interface AnimationManagerOptions {
  /** Maximum concurrent animations */
  maxConcurrent?: number
  /** Stagger delay between animations in milliseconds */
  staggerDelay?: number
}

/**
 * Queue item for animation manager
 */
interface AnimationQueueItem {
  frameId: string
  type: AnimationType
  resolve: () => void
}

/**
 * Create an animation manager for batch animations
 */
export function createAnimationManager(options: AnimationManagerOptions = {}) {
  const { maxConcurrent = 5, staggerDelay = 50 } = options

  const queue: AnimationQueueItem[] = []
  const activeAnimations = new Set<string>()

  /**
   * Add animation to queue
   */
  function queueAnimation(frameId: string, type: AnimationType): Promise<void> {
    return new Promise((resolve) => {
      queue.push({ frameId, type, resolve })
      processQueue()
    })
  }

  /**
   * Process the animation queue
   */
  function processQueue(): void {
    while (queue.length > 0 && activeAnimations.size < maxConcurrent) {
      const item = queue.shift()
      if (!item) break

      activeAnimations.add(item.frameId)

      // Apply stagger delay
      setTimeout(() => {
        const config = ANIMATION_CONFIGS[item.type]

        // Complete after animation duration
        setTimeout(() => {
          activeAnimations.delete(item.frameId)
          item.resolve()
          processQueue()
        }, config.duration)
      }, staggerDelay * activeAnimations.size)
    }
  }

  /**
   * Trigger cascade animation (e.g., for invalidation)
   */
  async function cascadeAnimation(
    frameIds: string[],
    type: AnimationType
  ): Promise<void> {
    const promises = frameIds.map((id, index) =>
      new Promise<void>((resolve) => {
        setTimeout(() => {
          queueAnimation(id, type).then(resolve)
        }, index * staggerDelay)
      })
    )
    await Promise.all(promises)
  }

  return {
    queueAnimation,
    cascadeAnimation,
    getActiveCount: () => activeAnimations.size,
    getQueueLength: () => queue.length,
  }
}

/**
 * Get status change animation type
 */
export function getStatusChangeAnimation(
  oldStatus: FrameStatus,
  newStatus: FrameStatus
): AnimationType {
  if (newStatus === "completed") return "complete"
  if (newStatus === "invalidated") return "invalidate"
  if (newStatus === "in_progress" && oldStatus === "planned") return "activate"
  return "update"
}

export default useAnimation
