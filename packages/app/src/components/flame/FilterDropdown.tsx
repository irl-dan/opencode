/**
 * FilterDropdown Component
 * Phase 2.6: Dropdown for filtering frames by status
 */

import {
  createSignal,
  createMemo,
  Show,
  For,
  onMount,
  onCleanup,
  type Accessor,
} from "solid-js"
import { useFlame } from "./FlameProvider"
import type { FrameStatus } from "./types"
import { STATUS_COLORS, STATUS_LABELS } from "./constants"

export interface FilterOption {
  /** Status value */
  value: FrameStatus | "all"
  /** Display label */
  label: string
  /** Color for the indicator */
  color?: string
  /** Count of frames with this status */
  count?: number
}

export interface FilterDropdownProps {
  /** Currently selected filter(s) */
  selected?: (FrameStatus | "all")[]
  /** Whether to allow multiple selections */
  multiple?: boolean
  /** Callback when filter changes */
  onChange?: (selected: (FrameStatus | "all")[]) => void
  /** Additional CSS class */
  class?: string
}

const ALL_STATUSES: FrameStatus[] = [
  "planned",
  "in_progress",
  "completed",
  "failed",
  "blocked",
  "invalidated",
]

/**
 * FilterDropdown component for filtering frames by status
 */
export function FilterDropdown(props: FilterDropdownProps) {
  const flame = useFlame()

  const [isOpen, setIsOpen] = createSignal(false)
  const [selectedFilters, setSelectedFilters] = createSignal<(FrameStatus | "all")[]>(
    props.selected ?? ["all"]
  )

  let containerRef: HTMLDivElement | undefined

  const multiple = () => props.multiple ?? false

  // Count frames by status
  const statusCounts = createMemo(() => {
    const counts: Record<string, number> = { all: 0 }
    for (const status of ALL_STATUSES) {
      counts[status] = 0
    }

    for (const frame of Object.values(flame.state.frames)) {
      counts[frame.status] = (counts[frame.status] || 0) + 1
      counts.all++
    }

    return counts
  })

  // Build filter options
  const options = createMemo((): FilterOption[] => {
    const counts = statusCounts()
    const opts: FilterOption[] = [
      { value: "all", label: "All statuses", count: counts.all },
    ]

    for (const status of ALL_STATUSES) {
      opts.push({
        value: status,
        label: STATUS_LABELS[status],
        color: STATUS_COLORS[status],
        count: counts[status],
      })
    }

    return opts
  })

  // Get display label for button
  const buttonLabel = createMemo(() => {
    const selected = selectedFilters()
    if (selected.includes("all") || selected.length === 0) {
      return "All statuses"
    }
    if (selected.length === 1) {
      return STATUS_LABELS[selected[0] as FrameStatus] || "All statuses"
    }
    return `${selected.length} selected`
  })

  // Toggle a filter option
  function toggleFilter(value: FrameStatus | "all") {
    let newSelected: (FrameStatus | "all")[]

    if (multiple()) {
      if (value === "all") {
        // Selecting "all" clears other selections
        newSelected = ["all"]
      } else {
        const current = selectedFilters().filter((s) => s !== "all")
        if (current.includes(value)) {
          // Remove this filter
          newSelected = current.filter((s) => s !== value)
          // If nothing selected, default to all
          if (newSelected.length === 0) {
            newSelected = ["all"]
          }
        } else {
          // Add this filter
          newSelected = [...current, value]
        }
      }
    } else {
      // Single selection mode
      newSelected = [value]
      setIsOpen(false)
    }

    setSelectedFilters(newSelected)
    props.onChange?.(newSelected)
  }

  // Check if a filter is selected
  function isSelected(value: FrameStatus | "all"): boolean {
    return selectedFilters().includes(value)
  }

  // Close dropdown when clicking outside
  function handleClickOutside(e: MouseEvent) {
    if (containerRef && !containerRef.contains(e.target as Node)) {
      setIsOpen(false)
    }
  }

  // Handle keyboard navigation
  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      setIsOpen(false)
    }
  }

  onMount(() => {
    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
  })

  onCleanup(() => {
    document.removeEventListener("mousedown", handleClickOutside)
    document.removeEventListener("keydown", handleKeyDown)
  })

  return (
    <div
      ref={containerRef}
      class={`relative ${props.class || ""}`}
    >
      {/* Dropdown button */}
      <button
        type="button"
        class="flex items-center gap-2 px-3 py-1.5 text-12-regular bg-background-base border border-border-base rounded hover:bg-background-hover transition-colors focus:outline-none focus:ring-2 focus:ring-accent-base"
        onClick={() => setIsOpen(!isOpen())}
        aria-haspopup="listbox"
        aria-expanded={isOpen()}
        aria-label="Filter frames by status"
      >
        <svg
          class="w-4 h-4 text-text-subtle"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
          />
        </svg>
        <span class="text-text-base">{buttonLabel()}</span>
        <svg
          class={`w-4 h-4 text-text-subtle transition-transform ${isOpen() ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* Dropdown menu */}
      <Show when={isOpen()}>
        <div
          class="absolute z-50 w-48 mt-1 bg-background-surface border border-border-base rounded-md shadow-lg overflow-hidden"
          role="listbox"
          aria-label="Status filter options"
          aria-multiselectable={multiple()}
        >
          <For each={options()}>
            {(option) => (
              <button
                type="button"
                class={`w-full flex items-center gap-2 px-3 py-2 text-12-regular text-left transition-colors ${
                  isSelected(option.value)
                    ? "bg-accent-base/10 text-text-strong"
                    : "hover:bg-background-hover text-text-base"
                }`}
                onClick={() => toggleFilter(option.value)}
                role="option"
                aria-selected={isSelected(option.value)}
              >
                {/* Checkbox for multiple mode */}
                <Show when={multiple()}>
                  <span
                    class={`w-4 h-4 flex items-center justify-center border rounded ${
                      isSelected(option.value)
                        ? "bg-accent-base border-accent-base"
                        : "border-border-base"
                    }`}
                    aria-hidden="true"
                  >
                    <Show when={isSelected(option.value)}>
                      <svg
                        class="w-3 h-3 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="3"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </Show>
                  </span>
                </Show>

                {/* Color indicator */}
                <Show when={option.color}>
                  <span
                    class="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ "background-color": option.color }}
                    aria-hidden="true"
                  />
                </Show>

                {/* Label */}
                <span class="flex-1">{option.label}</span>

                {/* Count */}
                <Show when={option.count !== undefined}>
                  <span class="text-text-weak text-11-regular">
                    {option.count}
                  </span>
                </Show>
              </button>
            )}
          </For>
        </div>
      </Show>
    </div>
  )
}

/**
 * Hook for managing filter state with the FlameProvider
 */
export function useFrameFilter(initialFilters: (FrameStatus | "all")[] = ["all"]) {
  const flame = useFlame()
  const [filters, setFilters] = createSignal<(FrameStatus | "all")[]>(initialFilters)

  // Compute filtered frames
  const filteredFrames = createMemo(() => {
    const currentFilters = filters()

    // If "all" is selected, return all frames
    if (currentFilters.includes("all") || currentFilters.length === 0) {
      return Object.values(flame.state.frames)
    }

    // Filter by selected statuses
    return Object.values(flame.state.frames).filter((frame) =>
      currentFilters.includes(frame.status)
    )
  })

  // Compute filtered frame IDs
  const filteredFrameIDs = createMemo(() =>
    new Set(filteredFrames().map((f) => f.sessionID))
  )

  // Check if a frame passes the filter
  function passesFilter(frameID: string): boolean {
    return filteredFrameIDs().has(frameID)
  }

  return {
    filters,
    setFilters,
    filteredFrames,
    filteredFrameIDs,
    passesFilter,
  }
}

export default FilterDropdown
