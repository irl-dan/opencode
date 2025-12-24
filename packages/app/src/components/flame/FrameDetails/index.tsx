/**
 * FrameDetails Panel
 * Phase 2.3: Main details panel showing selected frame information
 */

import { Show, createMemo } from "solid-js"
import type { FrameMetadata } from "../types"
import { Header } from "./Header"
import { Artifacts } from "./Artifacts"
import { Decisions } from "./Decisions"
import { Summary } from "./Summary"

/**
 * Props for FrameDetails component
 */
export interface FrameDetailsProps {
  /** Frame to display (null when no selection) */
  frame: FrameMetadata | null
  /** Callback to close the panel */
  onClose: () => void
  /** Callback to edit goal (stub for Phase 2.4) */
  onEditGoal?: (frameId: string) => void
  /** Callback to add artifact (stub for Phase 2.4) */
  onAddArtifact?: (frameId: string) => void
  /** Callback to remove artifact (stub for Phase 2.4) */
  onRemoveArtifact?: (frameId: string, artifact: string) => void
  /** Callback to add decision (stub for Phase 2.4) */
  onAddDecision?: (frameId: string) => void
  /** Callback to remove decision (stub for Phase 2.4) */
  onRemoveDecision?: (frameId: string, decision: string, index: number) => void
  /** Callback to generate summary (stub for Phase 2.4) */
  onGenerateSummary?: (frameId: string) => void
}

/**
 * FrameDetails component - slide-out panel showing frame details
 */
export function FrameDetails(props: FrameDetailsProps) {
  // Memoize frame to prevent re-renders
  const frame = createMemo(() => props.frame)

  return (
    <Show when={frame()}>
      {(frameData) => (
        <div class="frame-details-panel flex flex-col h-full bg-background-base border-l border-border-weak-base overflow-hidden">
          {/* Header section */}
          <Header
            frame={frameData()}
            onClose={props.onClose}
            onEditGoal={
              props.onEditGoal
                ? () => props.onEditGoal?.(frameData().sessionID)
                : undefined
            }
          />

          {/* Scrollable content */}
          <div class="flex-1 overflow-y-auto">
            {/* Artifacts section */}
            <Artifacts
              artifacts={frameData().artifacts}
              onAdd={
                props.onAddArtifact
                  ? () => props.onAddArtifact?.(frameData().sessionID)
                  : undefined
              }
              onRemove={
                props.onRemoveArtifact
                  ? (artifact) =>
                      props.onRemoveArtifact?.(frameData().sessionID, artifact)
                  : undefined
              }
            />

            {/* Decisions section */}
            <Decisions
              decisions={frameData().decisions}
              onAdd={
                props.onAddDecision
                  ? () => props.onAddDecision?.(frameData().sessionID)
                  : undefined
              }
              onRemove={
                props.onRemoveDecision
                  ? (decision, index) =>
                      props.onRemoveDecision?.(
                        frameData().sessionID,
                        decision,
                        index
                      )
                  : undefined
              }
            />

            {/* Summary section */}
            <Summary
              summary={frameData().compactionSummary}
              onGenerate={
                props.onGenerateSummary
                  ? () => props.onGenerateSummary?.(frameData().sessionID)
                  : undefined
              }
            />

            {/* Invalidation reason if present */}
            <Show when={frameData().invalidationReason}>
              <div class="frame-details-section p-4">
                <h4 class="text-12-medium text-red-500 mb-2">
                  Invalidation Reason
                </h4>
                <div class="text-12-regular text-text-base bg-red-50 p-2 rounded border border-red-100">
                  {frameData().invalidationReason}
                </div>
                <Show when={frameData().invalidatedAt}>
                  <div class="mt-2 text-11-regular text-text-subtle">
                    Invalidated:{" "}
                    {new Date(frameData().invalidatedAt!).toLocaleString()}
                  </div>
                </Show>
              </div>
            </Show>

            {/* Planned children if present */}
            <Show
              when={
                frameData().plannedChildren &&
                frameData().plannedChildren!.length > 0
              }
            >
              <div class="frame-details-section p-4">
                <h4 class="text-12-medium text-text-base mb-2">
                  Planned Children ({frameData().plannedChildren!.length})
                </h4>
                <ul class="space-y-1">
                  {frameData().plannedChildren!.map((childId) => (
                    <li class="text-12-regular text-text-base py-1 px-2 bg-background-hover rounded">
                      <code class="font-mono text-11-regular">
                        {childId.substring(0, 12)}...
                      </code>
                    </li>
                  ))}
                </ul>
              </div>
            </Show>
          </div>
        </div>
      )}
    </Show>
  )
}

// Re-export sub-components
export { Header, Artifacts, Decisions, Summary }
export type { HeaderProps } from "./Header"
export type { ArtifactsProps } from "./Artifacts"
export type { DecisionsProps } from "./Decisions"
export type { SummaryProps } from "./Summary"

export default FrameDetails
