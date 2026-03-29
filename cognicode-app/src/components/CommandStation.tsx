"use client";

import { useState } from "react";
import type { GatekeeperResponse } from "@/lib/api";

interface CommandStationProps {
  onSubmitPR?: (code: string) => Promise<GatekeeperResponse>;
  currentCode?: string;
}

export default function CommandStation({
  onSubmitPR,
  currentCode,
}: CommandStationProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verdict, setVerdict] = useState<GatekeeperResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!currentCode?.trim() || !onSubmitPR) return;
    setIsSubmitting(true);
    setError(null);
    setVerdict(null);
    try {
      const result = await onSubmitPR(currentCode);
      setVerdict(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="shrink-0 border-t border-border bg-surface-alt">
      {verdict && (
        <div
          className={`flex items-center gap-3 px-4 py-2.5 border-b border-border ${
            verdict.verdict === "PASS" ? "bg-success/5" : "bg-danger/5"
          }`}
        >
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
              verdict.verdict === "PASS"
                ? "bg-success/20 text-success"
                : "bg-danger/20 text-danger"
            }`}
          >
            {verdict.verdict === "PASS" ? "✓" : "✗"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-bold ${
                  verdict.verdict === "PASS" ? "text-success" : "text-danger"
                }`}
              >
                {verdict.verdict}
              </span>
              <span className="text-xs text-text-muted">
                Score: {Math.round(verdict.overall_score * 100)}%
              </span>
              {verdict.metrics.length > 0 && (
                <span className="text-xs text-text-muted">
                  •{" "}
                  {verdict.metrics.map((m) => `${m.function_name}: ${m.estimated_big_o}`).join(", ")}
                </span>
              )}
            </div>
            {verdict.violations.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {verdict.violations.map((v, i) => (
                  <span
                    key={i}
                    className="rounded bg-danger/10 px-1.5 py-0.5 text-[10px] font-mono text-danger"
                  >
                    {v}
                  </span>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => setVerdict(null)}
            className="shrink-0 text-text-muted hover:text-text-primary cursor-pointer"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-danger/5">
          <span className="text-xs text-danger">{error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-auto shrink-0 text-text-muted hover:text-text-primary cursor-pointer"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <div className="px-4 py-3">
        <div className="flex items-center gap-2 mb-2.5">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-accent-bright">
            <polyline points="4 17 10 11 4 5" />
            <line x1="12" x2="20" y1="19" y2="19" />
          </svg>
          <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            PR Gatekeeper
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1 rounded-lg border border-border bg-background px-4 py-2.5 font-mono text-xs text-text-muted">
            {currentCode
              ? `Ready to evaluate • ${currentCode.split("\n").length} lines`
              : "Open a file to evaluate"}
          </div>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !currentCode?.trim()}
            className={`
              group relative shrink-0 cursor-pointer overflow-hidden rounded-xl px-6 py-2.5 font-semibold text-white transition-all duration-300
              ${
                isSubmitting
                  ? "bg-accent/50"
                  : "bg-gradient-to-r from-accent via-purple-500 to-accent animate-gradient-shift hover:shadow-[0_0_30px_rgba(99,102,241,0.4)] active:scale-[0.98]"
              }
              disabled:cursor-not-allowed disabled:opacity-50
            `}
          >
            <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"></span>
            <span className="relative flex items-center justify-center gap-2 text-sm tracking-wide whitespace-nowrap">
              {isSubmitting ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                    <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
                  </svg>
                  Evaluating...
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 12l2 2 4-4" />
                    <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z" />
                  </svg>
                  Evaluate PR
                </>
              )}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
