/**
 * SearchBar Component
 * Phase 2.6: Search input for filtering frames by goal text
 */

import {
  createSignal,
  createEffect,
  onMount,
  onCleanup,
  Show,
  For,
  type Accessor,
} from "solid-js"
import { useFlame } from "./FlameProvider"
import { searchFrames } from "./utils/tree"
import type { FrameMetadata } from "./types"

export interface SearchBarProps {
  /** Placeholder text */
  placeholder?: string
  /** Callback when search query changes */
  onSearch?: (query: string) => void
  /** Callback when a frame is selected from results */
  onSelectFrame?: (frame: FrameMetadata) => void
  /** Whether to show search results dropdown */
  showResults?: boolean
  /** Maximum results to display */
  maxResults?: number
  /** Debounce delay in ms */
  debounceMs?: number
  /** Additional CSS class */
  class?: string
}

/**
 * Debounce utility function
 */
function debounce<T extends (...args: Parameters<T>) => void>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | undefined

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }
    timeoutId = setTimeout(() => fn(...args), delay)
  }
}

/**
 * Highlight matching text in a string
 */
function highlightMatch(text: string, query: string): { text: string; highlighted: boolean }[] {
  if (!query) return [{ text, highlighted: false }]

  const lowerText = text.toLowerCase()
  const lowerQuery = query.toLowerCase()
  const index = lowerText.indexOf(lowerQuery)

  if (index === -1) return [{ text, highlighted: false }]

  const parts: { text: string; highlighted: boolean }[] = []

  if (index > 0) {
    parts.push({ text: text.substring(0, index), highlighted: false })
  }
  parts.push({ text: text.substring(index, index + query.length), highlighted: true })
  if (index + query.length < text.length) {
    parts.push({ text: text.substring(index + query.length), highlighted: false })
  }

  return parts
}

/**
 * SearchBar component for filtering frames
 */
export function SearchBar(props: SearchBarProps) {
  const flame = useFlame()

  const [query, setQuery] = createSignal("")
  const [results, setResults] = createSignal<FrameMetadata[]>([])
  const [isOpen, setIsOpen] = createSignal(false)
  const [selectedIndex, setSelectedIndex] = createSignal(-1)
  const [isFocused, setIsFocused] = createSignal(false)

  let inputRef: HTMLInputElement | undefined
  let containerRef: HTMLDivElement | undefined

  const maxResults = () => props.maxResults ?? 10
  const debounceMs = () => props.debounceMs ?? 150
  const showResults = () => props.showResults ?? true

  // Debounced search function
  const performSearch = debounce((searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([])
      setIsOpen(false)
      props.onSearch?.("")
      return
    }

    const matches = searchFrames(flame.state.frames, searchQuery)
      .slice(0, maxResults())

    setResults(matches)
    setIsOpen(matches.length > 0 && showResults())
    setSelectedIndex(-1)
    props.onSearch?.(searchQuery)
  }, debounceMs())

  // Handle input changes
  function handleInput(value: string) {
    setQuery(value)
    performSearch(value)
  }

  // Handle keyboard navigation
  function handleKeyDown(e: KeyboardEvent) {
    const currentResults = results()

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault()
        if (isOpen() && currentResults.length > 0) {
          setSelectedIndex((prev) =>
            prev < currentResults.length - 1 ? prev + 1 : 0
          )
        }
        break

      case "ArrowUp":
        e.preventDefault()
        if (isOpen() && currentResults.length > 0) {
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : currentResults.length - 1
          )
        }
        break

      case "Enter":
        e.preventDefault()
        if (isOpen() && selectedIndex() >= 0 && currentResults[selectedIndex()]) {
          selectFrame(currentResults[selectedIndex()])
        }
        break

      case "Escape":
        e.preventDefault()
        clearSearch()
        inputRef?.blur()
        break
    }
  }

  // Select a frame from results
  function selectFrame(frame: FrameMetadata) {
    flame.actions.selectFrame(frame.sessionID)
    props.onSelectFrame?.(frame)
    setIsOpen(false)
    setQuery("")
  }

  // Clear search
  function clearSearch() {
    setQuery("")
    setResults([])
    setIsOpen(false)
    setSelectedIndex(-1)
    props.onSearch?.("")
  }

  // Close dropdown when clicking outside
  function handleClickOutside(e: MouseEvent) {
    if (containerRef && !containerRef.contains(e.target as Node)) {
      setIsOpen(false)
    }
  }

  onMount(() => {
    document.addEventListener("mousedown", handleClickOutside)
  })

  onCleanup(() => {
    document.removeEventListener("mousedown", handleClickOutside)
  })

  return (
    <div
      ref={containerRef}
      class={`relative ${props.class || ""}`}
    >
      {/* Search input */}
      <div class="relative">
        <label class="sr-only" for="flame-search-input">
          Search frames by goal
        </label>
        <div class="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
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
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
        <input
          ref={inputRef}
          id="flame-search-input"
          type="search"
          class="w-full pl-8 pr-8 py-1.5 text-12-regular bg-background-base border border-border-base rounded focus:outline-none focus:ring-2 focus:ring-accent-base placeholder-text-subtle"
          placeholder={props.placeholder ?? "Search frames..."}
          value={query()}
          onInput={(e) => handleInput(e.currentTarget.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            setIsFocused(true)
            if (results().length > 0) {
              setIsOpen(true)
            }
          }}
          onBlur={() => setIsFocused(false)}
          role="combobox"
          aria-expanded={isOpen()}
          aria-controls="flame-search-results"
          aria-activedescendant={
            selectedIndex() >= 0 ? `flame-search-result-${selectedIndex()}` : undefined
          }
          aria-autocomplete="list"
        />
        <Show when={query()}>
          <button
            type="button"
            class="absolute inset-y-0 right-0 flex items-center pr-2 text-text-subtle hover:text-text-base"
            onClick={clearSearch}
            aria-label="Clear search"
          >
            <svg
              class="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </Show>
      </div>

      {/* Results dropdown */}
      <Show when={isOpen() && results().length > 0}>
        <ul
          id="flame-search-results"
          class="absolute z-50 w-full mt-1 bg-background-surface border border-border-base rounded-md shadow-lg max-h-64 overflow-auto"
          role="listbox"
          aria-label="Search results"
        >
          <For each={results()}>
            {(frame, index) => (
              <li
                id={`flame-search-result-${index()}`}
                class={`px-3 py-2 cursor-pointer transition-colors ${
                  selectedIndex() === index()
                    ? "bg-accent-base/10 text-text-strong"
                    : "hover:bg-background-hover text-text-base"
                }`}
                onClick={() => selectFrame(frame)}
                onMouseEnter={() => setSelectedIndex(index())}
                role="option"
                aria-selected={selectedIndex() === index()}
              >
                <div class="text-12-regular line-clamp-2">
                  <For each={highlightMatch(frame.goal, query())}>
                    {(part) => (
                      <span
                        class={part.highlighted ? "bg-yellow-200 text-yellow-800" : ""}
                      >
                        {part.text}
                      </span>
                    )}
                  </For>
                </div>
                <div class="flex items-center gap-2 mt-1">
                  <span
                    class="px-1.5 py-0.5 text-10-regular rounded"
                    classList={{
                      "bg-gray-100 text-gray-600": frame.status === "planned",
                      "bg-blue-100 text-blue-600": frame.status === "in_progress",
                      "bg-green-100 text-green-600": frame.status === "completed",
                      "bg-red-100 text-red-600": frame.status === "failed",
                      "bg-amber-100 text-amber-600": frame.status === "blocked",
                      "bg-gray-100 text-gray-500": frame.status === "invalidated",
                    }}
                  >
                    {frame.status.replace("_", " ")}
                  </span>
                </div>
              </li>
            )}
          </For>
        </ul>
      </Show>

      {/* No results message */}
      <Show when={isFocused() && query() && results().length === 0}>
        <div
          class="absolute z-50 w-full mt-1 px-3 py-2 bg-background-surface border border-border-base rounded-md shadow-lg text-12-regular text-text-subtle"
          role="status"
          aria-live="polite"
        >
          No frames found matching "{query()}"
        </div>
      </Show>
    </div>
  )
}

export default SearchBar
