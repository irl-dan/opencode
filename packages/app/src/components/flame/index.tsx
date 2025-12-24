/**
 * Flame Graph Module Exports
 * Phase 2.6: Public API for flame graph components with polish & integration
 */

// Provider and hook
export { FlameProvider, useFlame } from "./FlameProvider"

// Components
export { FlamePanel } from "./FlamePanel"
export { FlameGraph } from "./FlameGraph"
export { FrameRect, type FrameRectProps, type FrameNode } from "./FrameRect"
export { Connection, ConnectionLines, type ConnectionProps, type ConnectionLinesProps } from "./Connection"
export { ZoomControls, type ZoomControlsProps } from "./ZoomControls"
export { Legend, InlineLegend, type LegendProps } from "./Legend"

// Phase 2.6 Components: Error Boundary
export {
  FlameErrorBoundary,
  FlameErrorFallback,
  type FlameErrorBoundaryProps,
  type FlameErrorFallbackProps,
} from "./ErrorBoundary"

// Phase 2.6 Components: Loading States
export {
  SkeletonLoader,
  InlineSpinner,
  ProgressIndicator,
  OperationOverlay,
  useDebouncedLoading,
  type SkeletonLoaderProps,
  type InlineSpinnerProps,
  type ProgressIndicatorProps,
  type OperationOverlayProps,
} from "./LoadingStates"

// Phase 2.6 Components: Search and Filter
export {
  SearchBar,
  type SearchBarProps,
} from "./SearchBar"
export {
  FilterDropdown,
  useFrameFilter,
  type FilterDropdownProps,
  type FilterOption,
} from "./FilterDropdown"

// Phase 2.3 Components
export { Tooltip, useTooltip, type TooltipProps, type TooltipContent } from "./Tooltip"
export { ContextMenu, useContextMenu, type ContextMenuProps, type ContextMenuItem } from "./ContextMenu"
export {
  FrameDetails,
  Header as FrameDetailsHeader,
  Artifacts as FrameDetailsArtifacts,
  Decisions as FrameDetailsDecisions,
  Summary as FrameDetailsSummary,
  type FrameDetailsProps,
  type HeaderProps as FrameDetailsHeaderProps,
  type ArtifactsProps as FrameDetailsArtifactsProps,
  type DecisionsProps as FrameDetailsDecisionsProps,
  type SummaryProps as FrameDetailsSummaryProps,
} from "./FrameDetails"

// Phase 2.4 Dialog Components
export {
  PushFrame,
  PopFrame,
  PlanChildren,
  InvalidateFrame,
  EditGoal,
  useEditGoal,
  type PushFrameProps,
  type PopFrameProps,
  type PlanChildrenProps,
  type InvalidateFrameProps,
  type EditGoalProps,
} from "./dialogs"

// Phase 2.5 Components
export {
  ConnectionStatus,
  InlineConnectionStatus,
  type ConnectionStatusProps,
} from "./ConnectionStatus"

// Hooks
export { useZoom, type UseZoomOptions, type UseZoomReturn, type ZoomState, type ZoomControls as ZoomControlsType } from "./hooks/useZoom"
export { useLayout, calculateRecommendedHeight, type UseLayoutOptions, type UseLayoutReturn, type LayoutDimensions } from "./hooks/useLayout"
export { useKeyboard, type UseKeyboardOptions, type UseKeyboardReturn } from "./hooks/useKeyboard"

// Phase 2.5 Hooks
export {
  useFlameEvents,
  FlameEventTypes,
  calculateReconnectDelay,
  type ConnectionStatus as ConnectionStatusType,
  type UseFlameEventsOptions,
  type UseFlameEventsReturn,
} from "./hooks/useFlameEvents"
export {
  useAnimation,
  createAnimationManager,
  getStatusChangeAnimation,
  ANIMATION_CONFIGS,
  type AnimationType,
  type AnimationConfig,
  type FrameAnimationState,
  type UseAnimationOptions,
  type UseAnimationReturn,
  type AnimationManagerOptions,
} from "./hooks/useAnimation"

// Types
export type {
  FrameStatus,
  FrameMetadata,
  FlameState,
  D3HierarchyNode,
  FlameActions,
  FlameContextValue,
} from "./types"

// Constants
export {
  STATUS_COLORS,
  STATUS_OPACITY,
  STATUS_ICONS,
  STATUS_LABELS,
  PANEL_DIMENSIONS,
  FRAME_DIMENSIONS,
  ANIMATION_DURATIONS,
  ZOOM_CONFIG,
  CACHE_CONFIG,
  SSE_CONFIG,
  EMPTY_FLAME_STATE,
} from "./constants"

// Utilities
export {
  buildHierarchy,
  getAncestors,
  getChildren,
  getSiblings,
  getDescendants,
  getPathToFrame,
  countFrames,
  searchFrames,
  getMaxDepth,
} from "./utils/tree"

export {
  fetchFlameState,
  createFlameStateFetcher,
  validateFlameState,
  executeFlameAction,
  createFlameActionExecutor,
  type FlameToolResult,
} from "./utils/api"
