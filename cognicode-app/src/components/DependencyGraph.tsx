"use client";

import {
  ReactFlow,
  Background,
  Controls,
  type Node,
  type Edge,
  Handle,
  Position,
  BackgroundVariant,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { memo, useState, useCallback } from "react";

const statusColors: Record<string, { bg: string; border: string; dot: string; text: string }> = {
  healthy: {
    bg: "rgba(34, 197, 94, 0.08)",
    border: "rgba(34, 197, 94, 0.3)",
    dot: "#22c55e",
    text: "#4ade80",
  },
  warning: {
    bg: "rgba(245, 158, 11, 0.08)",
    border: "rgba(245, 158, 11, 0.3)",
    dot: "#f59e0b",
    text: "#fbbf24",
  },
  critical: {
    bg: "rgba(239, 68, 68, 0.08)",
    border: "rgba(239, 68, 68, 0.3)",
    dot: "#ef4444",
    text: "#f87171",
  },
};

const ServiceNode = memo(({ data }: { data: Record<string, string> }) => {
  const status = statusColors[data.status] || statusColors.healthy;
  const isCritical = data.stressLevel === "critical";
  const isSimulated = !!data.stressLevel;

  return (
    <div
      className={`group relative rounded-xl border px-5 py-4 shadow-lg backdrop-blur-sm transition-all duration-300 hover:scale-105 ${
        isCritical ? "animate-pulse" : ""
      }`}
      style={{
        background: isCritical
          ? "linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(24, 24, 27, 0.95))"
          : `linear-gradient(135deg, ${status.bg}, rgba(24, 24, 27, 0.95))`,
        borderColor: isCritical ? "#ef4444" : status.border,
        minWidth: 180,
        boxShadow: isCritical
          ? "0 0 20px rgba(239, 68, 68, 0.4), 0 0 60px rgba(239, 68, 68, 0.15)"
          : isSimulated && data.stressLevel === "warning"
          ? "0 0 15px rgba(245, 158, 11, 0.3)"
          : "none",
      }}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !border-2 !bg-zinc-700 !border-zinc-500" />
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !border-2 !bg-zinc-700 !border-zinc-500" />
      <Handle type="source" position={Position.Right} id="right" className="!h-2 !w-2 !border-2 !bg-zinc-700 !border-zinc-500" />
      <Handle type="target" position={Position.Left} id="left" className="!h-2 !w-2 !border-2 !bg-zinc-700 !border-zinc-500" />
      <div className="flex items-center gap-3">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg text-lg"
          style={{ background: status.bg, border: `1px solid ${status.border}` }}
        >
          {data.icon}
        </div>
        <div>
          <div className="text-sm font-semibold text-zinc-100">{data.label}</div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${isCritical ? "animate-ping" : "animate-pulse"}`}
              style={{ backgroundColor: status.dot }}
            ></span>
            <span className="text-xs font-medium" style={{ color: status.text }}>
              {data.statusLabel}
            </span>
          </div>
        </div>
      </div>
      {data.metric && (
        <div
          className="mt-3 flex items-center justify-between rounded-md px-3 py-1.5"
          style={{
            background: isCritical ? "rgba(239, 68, 68, 0.15)" : "rgba(0,0,0,0.3)",
          }}
        >
          <span className="text-xs text-zinc-500">{data.metricLabel}</span>
          <span
            className="font-mono text-xs font-semibold"
            style={{ color: isCritical ? "#f87171" : "#d4d4d8" }}
          >
            {data.metric}
          </span>
        </div>
      )}
    </div>
  );
});

ServiceNode.displayName = "ServiceNode";

const nodeTypes = { serviceNode: ServiceNode };

interface DependencyGraphProps {
  nodes?: Node[];
  edges?: Edge[];
  isLoading?: boolean;
  summary?: string;
  simulationSummary?: string;
  simulationFailed?: boolean;
  simulationWarnings?: string[];
  onSimulate?: (rps: number) => void;
  isSimulating?: boolean;
  hasGatekeeperMetrics?: boolean;
}

export default function DependencyGraph({
  nodes: propNodes,
  edges: propEdges,
  isLoading,
  summary,
  simulationSummary,
  simulationFailed,
  simulationWarnings,
  onSimulate,
  isSimulating,
  hasGatekeeperMetrics,
}: DependencyGraphProps) {
  const hasData = propNodes && propNodes.length > 0;
  const [sliderValue, setSliderValue] = useState(100);
  const [isSliderActive, setIsSliderActive] = useState(false);

  const formatRps = useCallback((val: number) => {
    if (val >= 1000) return `${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}k`;
    return String(val);
  }, []);

  const handleSliderChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    setSliderValue(val);
  }, []);

  const handleSimulateClick = useCallback(() => {
    if (onSimulate) {
      setIsSliderActive(true);
      onSimulate(sliderValue);
    }
  }, [onSimulate, sliderValue]);


  return (
    <div className="h-full w-full relative flex flex-col">
      {hasData && (
        <div className="shrink-0 border-b border-border bg-surface/80 backdrop-blur-sm px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-bright">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
              <span className="text-xs font-semibold text-text-primary whitespace-nowrap">Simulate Traffic</span>
            </div>
            <div className="flex-1 flex items-center gap-3">
              <div className="relative flex-1 flex items-center">
                <input
                  type="range"
                  min={100}
                  max={100000}
                  step={100}
                  value={sliderValue}
                  onChange={handleSliderChange}
                  className="simulation-slider w-full cursor-pointer"
                  style={{
                    ["--slider-percent" as string]: `${((sliderValue - 100) / (100000 - 100)) * 100}%`,
                    ["--slider-color" as string]: sliderValue > 10000
                      ? "#ef4444"
                      : sliderValue > 2000
                      ? "#f59e0b"
                      : "#22c55e",
                  }}
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${
                    sliderValue > 10000
                      ? "text-danger"
                      : sliderValue > 2000
                      ? "text-warning"
                      : "text-success"
                  }`}
                >
                  {formatRps(sliderValue)}
                </span>
                <span className="text-[10px] text-text-muted">req/s</span>
              </div>
              <button
                onClick={handleSimulateClick}
                disabled={isSimulating || !hasGatekeeperMetrics}
                className={`shrink-0 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isSliderActive && simulationFailed
                    ? "bg-danger/20 text-danger border border-danger/30"
                    : "bg-accent/15 text-accent-bright hover:bg-accent/25"
                }`}
                title={!hasGatekeeperMetrics ? "Run 'Evaluate PR' first to get complexity metrics" : ""}
              >
                {isSimulating ? (
                  <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                    <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
                  </svg>
                ) : (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                )}
                Run
              </button>
            </div>
          </div>
          {!hasGatekeeperMetrics && hasData && (
            <p className="mt-1.5 text-[10px] text-text-muted/60">
              Run &quot;Evaluate PR&quot; in the Archeologist tab first to calculate Big O metrics for each function
            </p>
          )}
        </div>
      )}

      {isSliderActive && simulationSummary && (
        <div
          className={`shrink-0 border-b px-4 py-2 ${
            simulationFailed
              ? "bg-danger/10 border-danger/20"
              : "bg-success/10 border-success/20"
          }`}
        >
          <div className="flex items-start gap-2">
            <span className={`mt-0.5 text-sm ${simulationFailed ? "text-danger" : "text-success"}`}>
              {simulationFailed ? "⚠" : "✓"}
            </span>
            <div className="flex-1 min-w-0">
              <p className={`text-xs font-medium ${simulationFailed ? "text-danger" : "text-success"}`}>
                {simulationSummary}
              </p>
              {simulationWarnings && simulationWarnings.length > 0 && (
                <div className="mt-1.5 space-y-1">
                  {simulationWarnings.map((w, i) => (
                    <p key={i} className="text-[10px] text-danger/80">→ {w}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 relative">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-surface/80 backdrop-blur-sm">
            <div className="relative">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent"></div>
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-text-secondary">Parsing AST...</p>
              <p className="mt-1 text-xs text-text-muted">Building dependency graph from code</p>
            </div>
          </div>
        )}

        {!hasData && !isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-text-muted/30">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
            </svg>
            <div className="text-center max-w-xs">
              <p className="text-sm font-medium text-text-secondary">No Blast Radius Data</p>
              <p className="mt-1 text-xs text-text-muted">
                Click &quot;Analyze&quot; on a file to parse its structure and visualize the dependency graph
              </p>
            </div>
          </div>
        )}

        {hasData && (
          <>
            {summary && !isSliderActive && (
              <div className="absolute top-3 left-14 z-10 rounded-lg bg-surface/90 border border-border px-3 py-1.5 backdrop-blur-sm">
                <span className="text-xs text-text-muted">{summary}</span>
              </div>
            )}
            <ReactFlow
              nodes={propNodes}
              edges={propEdges || []}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.3 }}
              proOptions={{ hideAttribution: true }}
              nodesDraggable={true}
              nodesConnectable={false}
              elementsSelectable={true}
              minZoom={0.3}
              maxZoom={2}
            >
              <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#27272a" />
              <Controls
                showInteractive={false}
                className="!bg-surface !border-border !shadow-xl [&>button]:!bg-surface [&>button]:!border-border [&>button]:!fill-zinc-400 [&>button:hover]:!bg-surface-alt"
              />
            </ReactFlow>
          </>
        )}
      </div>
    </div>
  );
}
