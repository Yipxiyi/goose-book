"use client";

import { memo, useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { renderFinalMarkdown, splitMarkdownChunks } from "@/lib/markdown/chunkedMarkdown";

interface StreamingMarkdownRendererProps {
  markdown: string;
  streaming?: boolean;
  className?: string;
  style?: CSSProperties;
}

function StreamingMarkdownRendererComponent({
  markdown,
  streaming = false,
  className = "",
  style,
}: StreamingMarkdownRendererProps) {
  const [visibleMarkdown, setVisibleMarkdown] = useState(markdown);

  useEffect(() => {
    if (!streaming) {
      setVisibleMarkdown(markdown);
      return;
    }

    const handle = window.setTimeout(() => {
      window.requestAnimationFrame(() => setVisibleMarkdown(markdown));
    }, 140);

    return () => window.clearTimeout(handle);
  }, [markdown, streaming]);

  const sourceMarkdown = streaming ? visibleMarkdown : markdown;
  const chunks = useMemo(
    () => splitMarkdownChunks(sourceMarkdown),
    [sourceMarkdown]
  );
  const finalHtml = useMemo(
    () => (!streaming ? renderFinalMarkdown(markdown) : ""),
    [streaming, markdown]
  );

  if (!streaming) {
    return (
      <div
        className={className}
        style={style}
        dangerouslySetInnerHTML={{ __html: finalHtml }}
      />
    );
  }

  return (
    <div className={className} style={style}>
      {chunks.map((chunk) =>
        chunk.complete ? (
          <div
            key={chunk.key}
            dangerouslySetInnerHTML={{ __html: chunk.html }}
          />
        ) : (
          <pre
            key={chunk.key}
            className="whitespace-pre-wrap font-serif text-inherit"
          >
            {chunk.markdown}
          </pre>
        )
      )}
      <span className="streaming-cursor" />
    </div>
  );
}

export const StreamingMarkdownRenderer = memo(StreamingMarkdownRendererComponent);
