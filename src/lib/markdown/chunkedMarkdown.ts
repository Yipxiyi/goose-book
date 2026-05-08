import DOMPurify from "dompurify";
import { marked } from "marked";

export interface MarkdownChunk {
  key: string;
  markdown: string;
  html: string;
  complete: boolean;
}

const CHUNK_BOUNDARY = /\n(?=#{1,6}\s)|\n{2,}/g;

function sanitize(html: string): string {
  return DOMPurify.sanitize(html);
}

function render(markdown: string): string {
  return sanitize(marked.parse(markdown, { async: false }) as string);
}

export function splitMarkdownChunks(markdown: string): MarkdownChunk[] {
  if (!markdown.trim()) {
    return [];
  }

  const boundaries = [...markdown.matchAll(CHUNK_BOUNDARY)].map((match) => ({
    index: match.index ?? 0,
    length: match[0].length,
  }));

  const chunks: MarkdownChunk[] = [];
  let start = 0;

  boundaries.forEach((boundary, index) => {
    const end = boundary.index + boundary.length;
    const part = markdown.slice(start, end).trim();
    if (part) {
      chunks.push({
        key: `${index}-${start}`,
        markdown: part,
        html: render(part),
        complete: true,
      });
    }
    start = end;
  });

  const tail = markdown.slice(start).trim();
  if (tail) {
    const complete = /\n{2,}$/.test(markdown) || /^#{1,6}\s/m.test(tail);
    chunks.push({
      key: `tail-${start}`,
      markdown: tail,
      html: complete ? render(tail) : "",
      complete,
    });
  }

  return chunks;
}

export function renderFinalMarkdown(markdown: string): string {
  return render(markdown);
}
