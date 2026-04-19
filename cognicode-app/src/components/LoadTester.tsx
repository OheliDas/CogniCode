"use client";

import { useState, useCallback } from "react";
import { runStressTest, type StressTestResponse } from "@/lib/api";

interface StressTesterProps {
  hasCodebase?: boolean;
  codebaseFiles?: { path: string; content: string }[];
  folderName?: string;
}

export default function StressTester({ hasCodebase, codebaseFiles, folderName }: StressTesterProps) {
  const [numUsers, setNumUsers] = useState(10);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<StressTestResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRun = useCallback(async () => {
    if (!codebaseFiles?.length) return;
    setIsRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await runStressTest({
        num_requests: numUsers,
        folder_name: folderName || "project",
        files: codebaseFiles,
      });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Stress test failed");
    } finally {
      setIsRunning(false);
    }
  }, [numUsers, codebaseFiles, folderName]);

  const verdictConfig = {
    PASS: { color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20", label: "PASS — System Stable" },
    DEGRADED: { color: "text-amber-400 bg-amber-500/10 border-amber-500/20", label: "DEGRADED — Performance Risk" },
    FAIL: { color: "text-red-400 bg-red-500/10 border-red-500/20", label: "FAIL — Bottlenecks Detected" },
  };

  const stressColors = {
    safe: { bg: "bg-emerald-500", text: "text-emerald-400", badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
    warning: { bg: "bg-amber-500", text: "text-amber-400", badge: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
    critical: { bg: "bg-red-500", text: "text-red-400", badge: "bg-red-500/10 text-red-400 border-red-500/20" },
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="shrink-0 border-b border-border px-5 py-3">
        <div className="flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-accent-bright">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
          <span className="text-sm font-semibold text-text-primary">Stress Test</span>
        </div>
        <p className="text-xs text-text-muted mt-0.5">Analyze your codebase for concurrency bottlenecks under simulated user load</p>
      </div>

      {/* Config */}
      <div className="shrink-0 border-b border-border px-5 py-4 space-y-4">
        {/* Concurrent users slider */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">Simulated Concurrent Users</label>
            <span className="text-sm font-bold text-accent-bright font-mono">{numUsers}</span>
          </div>
          <input
            type="range"
            min={1}
            max={100}
            value={numUsers}
            onChange={(e) => setNumUsers(parseInt(e.target.value))}
            className="w-full h-1.5 rounded-full bg-zinc-800 appearance-none cursor-pointer accent-accent"
          />
          <div className="flex justify-between text-[10px] text-text-muted mt-1">
            <span>1</span>
            <span>25</span>
            <span>50</span>
            <span>75</span>
            <span>100</span>
          </div>
        </div>

        {/* Run button */}
        <button
          onClick={handleRun}
          disabled={isRunning || !hasCodebase}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-accent/15 px-4 py-2.5 text-xs font-semibold text-accent-bright hover:bg-accent/25 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isRunning ? (
            <>
              <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
              </svg>
              Analyzing for {numUsers} concurrent users...
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
              Run Stress Test
            </>
          )}
        </button>
        {!hasCodebase && (
          <p className="text-[10px] text-text-muted text-center">Open a codebase folder to enable stress testing</p>
        )}
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {error && (
          <div className="mb-3 rounded-lg bg-danger/10 px-4 py-2 text-xs text-danger">{error}</div>
        )}

        {result ? (
          <div className="space-y-4 animate-fade-in-up">
            {/* Verdict banner */}
            <div className={`rounded-xl border px-4 py-3 ${verdictConfig[result.verdict].color}`}>
              <div className="flex items-center gap-2">
                {result.verdict === "PASS" ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                ) : result.verdict === "DEGRADED" ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                )}
                <span className="text-sm font-bold">{verdictConfig[result.verdict].label}</span>
              </div>
              <p className="text-xs mt-1.5 opacity-80">{result.summary}</p>
            </div>

            {/* Overview stats */}
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "Functions", value: result.total_functions_analyzed, color: "text-text-primary" },
                { label: "Safe", value: result.safe_count, color: "text-emerald-400" },
                { label: "Warning", value: result.warning_count, color: "text-amber-400" },
                { label: "Critical", value: result.critical_count, color: "text-red-400" },
              ].map((s) => (
                <div key={s.label} className="rounded-lg border border-border bg-surface px-2.5 py-2 text-center">
                  <div className={`text-lg font-bold font-mono ${s.color}`}>{s.value}</div>
                  <div className="text-[9px] text-text-muted uppercase tracking-wider">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Per-function results */}
            <div className="rounded-lg border border-border bg-surface overflow-hidden">
              <div className="px-4 py-2.5 border-b border-border/50 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">Function Bottleneck Analysis</span>
                <span className="text-[10px] text-text-muted font-mono">{result.analysis_time_ms.toFixed(0)}ms</span>
              </div>
              <div className="divide-y divide-border/30">
                {result.function_results.slice(0, 30).map((fn, i) => (
                  <div key={`${fn.function_name}-${i}`} className="flex items-center gap-3 px-4 py-2 hover:bg-white/[0.02] transition-colors">
                    {/* Status dot */}
                    <span className={`shrink-0 h-2 w-2 rounded-full ${stressColors[fn.stress_level].bg}`} />

                    {/* Function info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-text-primary truncate">{fn.function_name}</span>
                        <span className="text-[9px] text-text-muted font-mono truncate">{fn.file}</span>
                      </div>
                    </div>

                    {/* Complexity badge */}
                    <span className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-mono font-medium bg-zinc-800 text-zinc-400 border border-zinc-700/50">
                      {fn.complexity}
                    </span>

                    {/* Latency */}
                    <span className={`shrink-0 w-16 text-right text-[10px] font-mono font-medium ${stressColors[fn.stress_level].text}`}>
                      {fn.estimated_latency_ms.toFixed(0)}ms
                    </span>

                    {/* Stress badge */}
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase border ${stressColors[fn.stress_level].badge}`}>
                      {fn.stress_level}
                    </span>
                  </div>
                ))}
                {result.function_results.length > 30 && (
                  <div className="px-4 py-2 text-center text-[10px] text-text-muted">
                    +{result.function_results.length - 30} more functions (all safe)
                  </div>
                )}
              </div>
            </div>

            {/* Warnings */}
            {result.warnings.length > 0 && (
              <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-red-400 mb-2">Bottleneck Details</div>
                <div className="space-y-1.5">
                  {result.warnings.map((w, i) => (
                    <p key={i} className="text-xs text-red-300/80 leading-relaxed">• {w}</p>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-text-muted/30">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            <div className="text-center max-w-xs">
              <p className="text-sm text-text-muted">Test your codebase under load</p>
              <p className="mt-1 text-xs text-text-muted/60">
                Set the number of concurrent users and analyze which functions in your code become bottlenecks.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
