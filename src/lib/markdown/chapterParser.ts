import type { StoryChapter, StoryLayer } from "@/types";

const HEADING_PATTERN = /^(#{1,3})\s+(.+)$/gm;
const WORDS_PER_MINUTE = 420;

function slugify(value: string, fallback: string): string {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

  return slug || fallback;
}

function buildChapterId(layer: StoryLayer, anchor: string, order: number): string {
  return `chapter-${layer.id}-${layer.level}-${order}-${anchor}`;
}

function estimateReadTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const chineseChars = (content.match(/[\u3400-\u9fff]/g) ?? []).length;
  const units = Math.max(words, Math.ceil(chineseChars / 2));
  return Math.max(30, Math.ceil((units / WORDS_PER_MINUTE) * 60));
}

function summarize(content: string): string {
  return content
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

export function parseChaptersFromLayer(layer: StoryLayer): StoryChapter[] {
  const headings = [...layer.content.matchAll(HEADING_PATTERN)].filter(
    (match) => match[1].length >= 2
  );

  if (headings.length > 0) {
    return headings.map((match, index) => {
      const next = headings[index + 1];
      const title = match[2].trim();
      const anchor = slugify(title, `chapter-${layer.level}-${index + 1}`);
      const content = layer.content
        .slice(match.index ?? 0, next?.index ?? layer.content.length)
        .trim();

      return {
        id: buildChapterId(layer, anchor, index + 1),
        title,
        order: index + 1,
        layerLevel: layer.level,
        anchor,
        content,
        summary: summarize(content),
        estimatedReadTime: estimateReadTime(content),
      };
    });
  }

  const paragraphs = layer.content
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
  const chunkSize = Math.max(3, Math.ceil(paragraphs.length / 4));
  const chunks: string[] = [];

  for (let index = 0; index < paragraphs.length; index += chunkSize) {
    chunks.push(paragraphs.slice(index, index + chunkSize).join("\n\n"));
  }

  return (chunks.length > 0 ? chunks : [layer.content]).map((content, index) => ({
    id: buildChapterId(layer, `chapter-${layer.level}-${index + 1}`, index + 1),
    title: layer.title || `Chapter ${index + 1}`,
    order: index + 1,
    layerLevel: layer.level,
    anchor: `chapter-${layer.level}-${index + 1}`,
    content,
    summary: summarize(content),
    estimatedReadTime: estimateReadTime(content),
  }));
}

export function parseChaptersFromMarkdown(layers: StoryLayer[]): StoryChapter[] {
  return layers.flatMap(parseChaptersFromLayer);
}
