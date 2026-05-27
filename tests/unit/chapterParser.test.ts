import { describe, expect, it } from "vitest";
import { parseChaptersFromMarkdown } from "@/lib/markdown/chapterParser";
import { normalizeStoryForStorage } from "@/lib/services/storageRepair";
import type { Story } from "@/types";

function makeStory(overrides: Partial<Story> = {}): Story {
  return {
    id: "story-1",
    createdAt: "2026-05-11T00:00:00.000Z",
    topic: "Underground cities",
    title: "Underground cities",
    language: "en",
    layers: [
      {
        id: "layer-1",
        level: 2,
        codeName: "Gosling",
        title: "Underground cities",
        content: "## First Room\n\nA hidden room.\n\n## Second Room\n\nA deeper room.",
        readTime: 120,
      },
    ],
    currentLayer: 2,
    narrativeStyle: "story",
    estimatedReadTime: 120,
    tags: [],
    curiosityLinks: [],
    isFavorited: false,
    readProgress: 0,
    sourceReferences: [],
    suggestedLayer: 2,
    feedback: [],
    ...overrides,
  };
}

describe("chapter parser", () => {
  it("creates stable chapter ids from layer and heading anchors", () => {
    const chaptersA = parseChaptersFromMarkdown(makeStory().layers);
    const chaptersB = parseChaptersFromMarkdown(makeStory().layers);

    expect(chaptersA.map((chapter) => chapter.id)).toEqual(
      chaptersB.map((chapter) => chapter.id)
    );
    expect(chaptersA[0]?.id).toContain("first-room");
  });

  it("merges missing chapters when a new layer is added to an existing story", () => {
    const existing = normalizeStoryForStorage(makeStory());
    const next = normalizeStoryForStorage({
      ...existing,
      layers: [
        ...existing.layers,
        {
          id: "layer-2",
          level: 3,
          codeName: "Goose",
          title: "Deeper",
          content: "## Third Room\n\nA larger chamber.",
          readTime: 300,
        },
      ],
      currentLayer: 3,
    });

    expect(existing.chapters?.some((chapter) => chapter.layerLevel === 3)).toBe(
      false
    );
    expect(next.chapters?.some((chapter) => chapter.layerLevel === 3)).toBe(true);
  });

  it("uses stable numbered titles when content has no chapter headings", () => {
    const chapters = parseChaptersFromMarkdown([
      {
        id: "layer-no-headings",
        level: 2,
        codeName: "Gosling",
        title: "Repeated layer title",
        content: "First paragraph.\n\nSecond paragraph.\n\nThird paragraph.\n\nFourth paragraph.",
        readTime: 120,
      },
    ]);

    expect(chapters.map((chapter) => chapter.title)).toEqual([
      "Chapter 1",
      "Chapter 2",
      "Chapter 3",
      "Chapter 4",
    ]);
  });
});
