"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface DocumentViewerProps {
  markdown?: string;
  isLoading?: boolean;
  patterns?: string[];
  confidence?: number;
}

const EMPTY_STATE_MD = `# Architecture Summary

> Click **"Analyze"** in the editor toolbar to generate a live architecture breakdown of your code.

## What you'll see

- **Architecture patterns** detected in your codebase
- **Class & module hierarchy** with data flow analysis
- **External dependencies** and integration points
- **Risk assessment** and recommendations

The analysis is powered by **Groq AI** and works with Python, C++, JavaScript, and more.
`;

export default function DocumentViewer({
  markdown,
  isLoading,
  patterns,
  confidence,
}: DocumentViewerProps) {
  const content = markdown || EMPTY_STATE_MD;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {(patterns || confidence !== undefined) && (
        <div className="flex shrink-0 items-center gap-2 border-b border-border px-5 py-2">
          {patterns && patterns.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {patterns.map((p) => (
                <span
                  key={p}
                  className="rounded-full bg-purple-500/15 px-2 py-0.5 text-[11px] font-medium text-purple-400"
                >
                  {p}
                </span>
              ))}
            </div>
          )}
          {confidence !== undefined && (
            <span className="ml-auto shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-mono font-medium text-accent-bright">
              {Math.round(confidence * 100)}% confidence
            </span>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-6 py-5">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-4 py-20">
            <div className="relative">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent"></div>
              <div className="absolute inset-0 h-8 w-8 animate-ping rounded-full border border-accent/20"></div>
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-text-secondary">
                Analyzing architecture...
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Gemini is parsing your code structure
              </p>
            </div>
          </div>
        ) : (
          <div className="markdown-body">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {content}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
