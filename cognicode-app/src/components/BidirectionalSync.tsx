"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  syncCodeToDoc,
  syncDocToCode,
  type CodeToDocResponse,
  type DocToCodeResponse,
} from "@/lib/api";

interface BidirectionalSyncProps {
  currentCode: string;
  language: string;
  isNewFile?: boolean;
}

export default function BidirectionalSync({
  currentCode,
  language,
  isNewFile,
}: BidirectionalSyncProps) {
  const [mode, setMode] = useState<"code-to-doc" | "doc-to-code">("code-to-doc");

  // Code → Doc state
  const [docResult, setDocResult] = useState<CodeToDocResponse | null>(null);
  const [isDocLoading, setIsDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);

  // Doc → Code state
  const [markdownInput, setMarkdownInput] = useState("");
  const [codeResult, setCodeResult] = useState<DocToCodeResponse | null>(null);
  const [isCodeLoading, setIsCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  // Auto-sync state
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [syncedCode, setSyncedCode] = useState<string>("");
  const [driftDetected, setDriftDetected] = useState(false);
  const [changeCount, setChangeCount] = useState(0);

  // Refs for debouncing
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialSyncRef = useRef(false);
  const prevCodeRef = useRef<string>("");
  const isMountedRef = useRef(true);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Core sync function
  const performSync = useCallback(async (code: string, isAutomatic: boolean = false) => {
    if (!code.trim()) return;
    if (isDocLoading) return; // prevent overlapping syncs

    setIsDocLoading(true);
    setDocError(null);

    try {
      const result = await syncCodeToDoc({
        code,
        language,
        existing_doc: docResult?.updated_markdown || "",
      });

      if (!isMountedRef.current) return;

      setDocResult(result);
      setSyncedCode(code);
      setLastSyncedAt(new Date());
      setDriftDetected(false);
      setChangeCount(0);

      if (isAutomatic) {
        console.log("[BidirectionalSync] Auto-sync completed:", result.sync_status);
      }
    } catch (e) {
      if (!isMountedRef.current) return;
      setDocError(e instanceof Error ? e.message : "Sync failed");
    } finally {
      if (isMountedRef.current) {
        setIsDocLoading(false);
      }
    }
  }, [language, docResult, isDocLoading]);

  // Auto-sync on new file open
  useEffect(() => {
    if (isNewFile && currentCode.trim() && autoSyncEnabled && mode === "code-to-doc") {
      // Small delay to let the editor settle
      const timer = setTimeout(() => {
        if (isMountedRef.current) {
          isInitialSyncRef.current = true;
          performSync(currentCode, true);
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isNewFile]); // Only trigger when isNewFile flag changes

  // Detect drift and debounced auto-sync on code changes
  useEffect(() => {
    // Skip if code hasn't actually changed
    if (currentCode === prevCodeRef.current) return;
    prevCodeRef.current = currentCode;

    // Skip empty code
    if (!currentCode.trim()) return;

    // Check if code has drifted from last sync
    if (syncedCode && currentCode !== syncedCode) {
      setDriftDetected(true);
      setChangeCount(prev => prev + 1);
    }

    // Auto-sync with debounce
    if (autoSyncEnabled && mode === "code-to-doc" && syncedCode) {
      // Clear previous timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      // Set new debounce timer (2 seconds)
      debounceTimerRef.current = setTimeout(() => {
        if (isMountedRef.current && currentCode !== syncedCode && currentCode.trim()) {
          performSync(currentCode, true);
        }
      }, 2000);
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [currentCode, autoSyncEnabled, mode, syncedCode]);

  // Manual sync
  const handleCodeToDoc = useCallback(async () => {
    await performSync(currentCode, false);
  }, [currentCode, performSync]);

  const handleDocToCode = useCallback(async () => {
    if (!markdownInput.trim()) return;
    setIsCodeLoading(true);
    setCodeError(null);
    try {
      const result = await syncDocToCode({
        markdown: markdownInput,
        target_language: language,
      });
      setCodeResult(result);
    } catch (e) {
      setCodeError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setIsCodeLoading(false);
    }
  }, [markdownInput, language]);

  // Format relative time
  const getRelativeTime = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 5) return "just now";
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    return `${diffHr}h ago`;
  };

  // Auto-refresh the relative time display
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!lastSyncedAt) return;
    const interval = setInterval(() => setTick(t => t + 1), 10000);
    return () => clearInterval(interval);
  }, [lastSyncedAt]);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Mode Toggle + Controls */}
      <div className="flex items-center gap-1 border-b border-border px-4 py-2">
        <button
          onClick={() => setMode("code-to-doc")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
            mode === "code-to-doc"
              ? "bg-accent/15 text-accent-bright"
              : "text-text-muted hover:text-text-secondary"
          }`}
        >
          Code → Docs
        </button>
        <button
          onClick={() => setMode("doc-to-code")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
            mode === "doc-to-code"
              ? "bg-accent/15 text-accent-bright"
              : "text-text-muted hover:text-text-secondary"
          }`}
        >
          Docs → Code
        </button>

        <div className="ml-auto flex items-center gap-2">
          {/* Drift indicator */}
          {driftDetected && !isDocLoading && (
            <span className="flex items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-0.5 text-[10px] font-medium text-warning animate-pulse">
              <span className="h-1.5 w-1.5 rounded-full bg-warning"></span>
              Drift Detected
              {changeCount > 0 && (
                <span className="text-warning/70">({changeCount})</span>
              )}
            </span>
          )}

          {/* Last synced time */}
          {lastSyncedAt && !driftDetected && (
            <span className="flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-0.5 text-[10px] font-medium text-success/80">
              <span className="h-1.5 w-1.5 rounded-full bg-success"></span>
              Synced {getRelativeTime(lastSyncedAt)}
            </span>
          )}

          {/* Loading indicator */}
          {isDocLoading && (
            <span className="flex items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-0.5 text-[10px] font-medium text-accent-bright">
              <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
              </svg>
              Syncing...
            </span>
          )}

          {/* Auto-sync toggle */}
          {mode === "code-to-doc" && (
            <button
              onClick={() => setAutoSyncEnabled(!autoSyncEnabled)}
              className={`group flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-all cursor-pointer ${
                autoSyncEnabled
                  ? "bg-success/10 text-success hover:bg-success/20"
                  : "bg-zinc-500/10 text-text-muted hover:bg-zinc-500/20"
              }`}
              title={autoSyncEnabled ? "Auto-sync is ON — docs update automatically as you type" : "Auto-sync is OFF — click Generate Docs to sync manually"}
            >
              <div className={`relative h-3.5 w-6 rounded-full transition-colors duration-200 ${
                autoSyncEnabled ? "bg-success/60" : "bg-zinc-600"
              }`}>
                <div className={`absolute top-[2px] h-2.5 w-2.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  autoSyncEnabled ? "translate-x-[10px]" : "translate-x-[2px]"
                }`}></div>
              </div>
              Auto
            </button>
          )}

          <span className="rounded-full bg-purple-500/15 px-2 py-0.5 text-[10px] font-medium text-purple-400">
            Bidirectional Sync
          </span>
        </div>
      </div>

      {/* Code → Doc Mode */}
      {mode === "code-to-doc" && (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-3 border-b border-border">
            <div className="flex-1">
              <p className="text-sm font-medium text-text-primary">Generate Documentation from Code</p>
              <p className="text-xs text-text-muted mt-0.5">
                {autoSyncEnabled
                  ? "Auto-syncing — documentation updates live as you edit code"
                  : "Click Generate Docs to create documentation from your current code"
                }
              </p>
            </div>
            <button
              onClick={handleCodeToDoc}
              disabled={isDocLoading || !currentCode.trim()}
              className="shrink-0 flex items-center gap-1.5 rounded-lg bg-accent/15 px-4 py-1.5 text-xs font-semibold text-accent-bright transition-all hover:bg-accent/25 active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isDocLoading ? (
                <>
                  <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                    <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
                  </svg>
                  Syncing...
                </>
              ) : driftDetected ? (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17 1l4 4-4 4" /><path d="M3 11V9a4 4 0 0 1 4-4h14" />
                    <path d="M7 23l-4-4 4-4" /><path d="M21 13v2a4 4 0 0 1-4 4H3" />
                  </svg>
                  Re-sync Now
                </>
              ) : (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Generate Docs
                </>
              )}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            {docError && (
              <div className="mb-3 rounded-lg bg-danger/10 px-4 py-2 text-xs text-danger">{docError}</div>
            )}
            {docResult ? (
              <div className={`transition-opacity duration-500 ${isDocLoading ? "opacity-50" : "opacity-100"}`}>
                {docResult.changes_detected.length > 0 && (
                  <div className="mb-4 flex flex-wrap gap-1.5">
                    {docResult.changes_detected.map((c, i) => (
                      <span key={i} className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-medium text-success">
                        {c}
                      </span>
                    ))}
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      docResult.sync_status === "synced" ? "bg-success/15 text-success" : "bg-warning/15 text-warning"
                    }`}>
                      {docResult.sync_status}
                    </span>
                  </div>
                )}
                <div className="markdown-body">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {docResult.updated_markdown}
                  </ReactMarkdown>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 py-16">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-text-muted/30">
                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                {autoSyncEnabled ? (
                  <div className="text-center">
                    <p className="text-sm text-text-muted">Open a file to auto-generate documentation</p>
                    <p className="text-xs text-text-muted/60 mt-1">Docs will update automatically as you edit</p>
                  </div>
                ) : (
                  <p className="text-sm text-text-muted">Click &quot;Generate Docs&quot; to create documentation from your code</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Doc → Code Mode */}
      {mode === "doc-to-code" && (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-3 border-b border-border">
            <div className="flex-1">
              <p className="text-sm font-medium text-text-primary">Generate Code from Documentation</p>
              <p className="text-xs text-text-muted mt-0.5">
                Write requirements in Markdown → get production-ready {language} code
              </p>
            </div>
            <button
              onClick={handleDocToCode}
              disabled={isCodeLoading || !markdownInput.trim()}
              className="shrink-0 flex items-center gap-1.5 rounded-lg bg-accent/15 px-4 py-1.5 text-xs font-semibold text-accent-bright transition-all hover:bg-accent/25 active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCodeLoading ? (
                <>
                  <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                    <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="16 18 22 12 16 6" />
                    <polyline points="8 6 2 12 8 18" />
                  </svg>
                  Generate Code
                </>
              )}
            </button>
          </div>

          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Input */}
            <div className="flex-1 min-h-0">
              <textarea
                value={markdownInput}
                onChange={(e) => setMarkdownInput(e.target.value)}
                placeholder={"Write your requirements in Markdown...\n\nExample:\n# User Authentication Module\n\n## Requirements\n- Login with email/password\n- JWT token generation\n- Password hashing with bcrypt\n- Rate limiting on login attempts"}
                className="h-full w-full resize-none bg-transparent px-5 py-4 font-mono text-xs text-text-primary placeholder:text-text-muted/40 focus:outline-none"
              />
            </div>

            {/* Output */}
            {(codeResult || codeError) && (
              <div className="border-t border-border flex-1 min-h-0 overflow-y-auto">
                {codeError && (
                  <div className="px-5 py-3 text-xs text-danger">{codeError}</div>
                )}
                {codeResult && (
                  <div className="px-5 py-4">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-mono font-medium text-accent-bright">
                        {codeResult.language}
                      </span>
                      <span className="text-[10px] text-text-muted">
                        Completeness: {Math.round(codeResult.completeness_score * 100)}%
                      </span>
                    </div>
                    <pre className="rounded-lg bg-black/30 p-4 overflow-x-auto">
                      <code className="font-mono text-xs text-text-primary whitespace-pre">
                        {codeResult.generated_code}
                      </code>
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
