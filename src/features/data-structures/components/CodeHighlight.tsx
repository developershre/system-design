import { useMemo, type Ref } from "react";
import {
  tokenizeCode,
  tokenizeLines,
  type CodeToken,
  type TokenType,
} from "@/features/data-structures/lib/highlight";
import { cn } from "cn";

const tokenClass = (type: TokenType) => `tok tok-${type}`;

function TokenRun({ tokens }: { tokens: CodeToken[] }) {
  return (
    <>
      {tokens.map((token, idx) => (
        <span key={idx} className={tokenClass(token.t)}>
          {token.v}
        </span>
      ))}
    </>
  );
}

interface CodeHighlightLayerProps {
  code: string;
  /** Mirror the textarea's wrap mode so both layers break lines identically. */
  wordWrap: boolean;
  /** Step-through execution line (1-based), highlighted in emerald. */
  activeLine?: number;
  /** Caret line (1-based), lightly tinted. */
  cursorLine?: number;
  /** Line the last runtime error was reported on (1-based), tinted red. */
  errorLine?: number;
  /** Exposed so the parent can keep the layer scrolled in sync with the textarea. */
  layerRef?: Ref<HTMLPreElement>;
}

/**
 * Decorative, non-interactive layer painted directly underneath the editor's
 * transparent `<textarea>`. Padding, font, size and line-height must stay in
 * lock-step with the textarea or the two layers drift apart.
 */
export function CodeHighlightLayer({
  code,
  wordWrap,
  activeLine,
  cursorLine,
  errorLine,
  layerRef,
}: CodeHighlightLayerProps) {
  const tokenLines = useMemo(() => tokenizeLines(code), [code]);

  return (
    <pre
      ref={layerRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden py-3 font-mono text-[13px] leading-6 select-none",
        wordWrap ? "whitespace-pre-wrap warp-break-words" : "whitespace-pre",
      )}
    >
      {tokenLines.map((tokens, idx) => {
        const lineNo = idx + 1;
        const isExecLine = activeLine === lineNo;
        const isCursorLine = cursorLine === lineNo;
        const isErrorLine = errorLine === lineNo;
        return (
          <div
            key={lineNo}
            className={cn(
              "code-line",
              // Without wrapping, let the band stretch across the full
              // horizontally-scrolled buffer instead of only the viewport.
              !wordWrap && "w-max min-w-full",
              isCursorLine && "code-line--cursor",
              isExecLine && "code-line--exec",
              isErrorLine && "code-line--error",
            )}
          >
            {tokens.length === 0 ? "\u00a0" : <TokenRun tokens={tokens} />}
          </div>
        );
      })}
    </pre>
  );
}

/**
 * Colourised inline text — used for console output so results read like code
 * instead of a flat wall of grey.
 */
export function InlineCodeText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const tokens = useMemo(() => tokenizeCode(text), [text]);
  return (
    <span className={cn("whitespace-pre-wrap warp-break-words", className)}>
      <TokenRun tokens={tokens} />
    </span>
  );
}
