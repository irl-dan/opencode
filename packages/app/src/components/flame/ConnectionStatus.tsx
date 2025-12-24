/**
 * ConnectionStatus Component
 * Phase 2.5: Visual indicator for SSE connection status
 */

import { type Component, type Accessor, Show, createMemo } from "solid-js"
import type { ConnectionStatus as ConnectionStatusType } from "./hooks/useFlameEvents"

/**
 * Props for ConnectionStatus component
 */
export interface ConnectionStatusProps {
  /** Current connection status */
  status: Accessor<ConnectionStatusType>
  /** Callback to retry connection */
  onRetry?: () => void
  /** Show as compact indicator (default: false) */
  compact?: boolean
  /** Additional CSS classes */
  class?: string
}

/**
 * Status configuration
 */
interface StatusConfig {
  color: string
  bgColor: string
  label: string
  showSpinner: boolean
  showRetry: boolean
}

const STATUS_CONFIGS: Record<ConnectionStatusType, StatusConfig> = {
  connected: {
    color: "#22C55E", // green-500
    bgColor: "rgba(34, 197, 94, 0.1)",
    label: "Connected",
    showSpinner: false,
    showRetry: false,
  },
  reconnecting: {
    color: "#F59E0B", // amber-500
    bgColor: "rgba(245, 158, 11, 0.1)",
    label: "Reconnecting...",
    showSpinner: true,
    showRetry: false,
  },
  disconnected: {
    color: "#EF4444", // red-500
    bgColor: "rgba(239, 68, 68, 0.1)",
    label: "Disconnected",
    showSpinner: false,
    showRetry: true,
  },
}

/**
 * Spinner SVG for reconnecting state
 */
const Spinner: Component = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    style={{
      animation: "spin 1s linear infinite",
    }}
  >
    <circle
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-dasharray="31.416"
      stroke-dashoffset="10"
    />
  </svg>
)

/**
 * Connection status indicator component
 */
export const ConnectionStatus: Component<ConnectionStatusProps> = (props) => {
  const config = createMemo(() => STATUS_CONFIGS[props.status()])

  // Compact mode just shows the dot
  if (props.compact) {
    return (
      <div
        class={props.class}
        style={{
          display: "inline-flex",
          "align-items": "center",
          gap: "4px",
        }}
        title={config().label}
      >
        <div
          style={{
            width: "8px",
            height: "8px",
            "border-radius": "50%",
            "background-color": config().color,
            position: "relative",
          }}
        >
          <Show when={config().showSpinner}>
            <div
              style={{
                position: "absolute",
                top: "-2px",
                left: "-2px",
                width: "12px",
                height: "12px",
                "border-radius": "50%",
                border: `2px solid ${config().color}`,
                "border-top-color": "transparent",
                animation: "spin 1s linear infinite",
              }}
            />
          </Show>
        </div>
      </div>
    )
  }

  // Full mode shows label and optional retry button
  return (
    <div
      class={props.class}
      style={{
        display: "inline-flex",
        "align-items": "center",
        gap: "8px",
        padding: "4px 8px",
        "border-radius": "4px",
        "background-color": config().bgColor,
        "font-size": "12px",
        color: config().color,
      }}
    >
      {/* Status dot */}
      <div
        style={{
          width: "8px",
          height: "8px",
          "border-radius": "50%",
          "background-color": config().color,
          "flex-shrink": 0,
        }}
      />

      {/* Spinner for reconnecting */}
      <Show when={config().showSpinner}>
        <Spinner />
      </Show>

      {/* Label */}
      <span>{config().label}</span>

      {/* Retry button */}
      <Show when={config().showRetry && props.onRetry}>
        <button
          onClick={props.onRetry}
          style={{
            background: "none",
            border: "none",
            color: "inherit",
            cursor: "pointer",
            padding: "2px 4px",
            "border-radius": "2px",
            "font-size": "11px",
            opacity: 0.8,
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.opacity = "1"
            e.currentTarget.style.textDecoration = "underline"
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.opacity = "0.8"
            e.currentTarget.style.textDecoration = "none"
          }}
        >
          Retry
        </button>
      </Show>
    </div>
  )
}

/**
 * Inline connection status for header bars
 */
export const InlineConnectionStatus: Component<ConnectionStatusProps> = (props) => {
  const config = createMemo(() => STATUS_CONFIGS[props.status()])

  return (
    <div
      class={props.class}
      style={{
        display: "inline-flex",
        "align-items": "center",
        gap: "6px",
      }}
    >
      {/* Animated dot */}
      <div
        style={{
          width: "6px",
          height: "6px",
          "border-radius": "50%",
          "background-color": config().color,
          transition: "background-color 0.3s ease",
        }}
      />

      {/* Show reconnecting spinner */}
      <Show when={config().showSpinner}>
        <span
          style={{
            "font-size": "10px",
            color: config().color,
            opacity: 0.8,
          }}
        >
          ...
        </span>
      </Show>

      {/* Retry link for disconnected */}
      <Show when={config().showRetry && props.onRetry}>
        <button
          onClick={props.onRetry}
          style={{
            background: "none",
            border: "none",
            color: config().color,
            cursor: "pointer",
            padding: "0",
            "font-size": "10px",
            opacity: 0.8,
          }}
        >
          [retry]
        </button>
      </Show>
    </div>
  )
}

export default ConnectionStatus
