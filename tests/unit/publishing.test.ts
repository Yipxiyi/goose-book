import { describe, expect, it } from "vitest";
import {
  assertPublishableShare,
  buildPublicShareRecord,
  isPubliclyReadableVisibility,
  normalizeAuthorProfile,
  normalizeVisibility,
} from "@/lib/services";
import type { Story } from "@/types";

function makeStory(): Story {
  return {
    id: "story-1",
    createdAt: "2026-05-11T00:00:00.000Z",
    topic: "Why do libraries feel alive?",
    title: "The Living Library",
    subtitle: "A quiet essay about shelves",
    language: "en",
    layers: [
      {
        id: "layer-1",
        level: 1,
        codeName: "Egg",
        title: "The Living Library",
        content: "Libraries feel alive because memory keeps moving through them.",
        readTime: 1,
      },
      {
        id: "layer-2",
        level: 2,
        codeName: "Gosling",
        title: "The Living Library",
        content:
          "## Arrival\n\nA reader enters quietly.\n\n## Stacks\n\nThe shelves answer in paper.",
        readTime: 2,
      },
    ],
    currentLayer: 2,
    narrativeStyle: "poetic",
    estimatedReadTime: 120,
    tags: [],
    curiosityLinks: [],
    isFavorited: false,
    readProgress: 0,
    sourceReferences: [],
    suggestedLayer: 2,
    feedback: [],
  };
}

describe("publishing", () => {
  it("normalizes visibility and author identity", () => {
    expect(normalizeVisibility("public")).toBe("public");
    expect(normalizeVisibility("unknown")).toBe("unlisted");
    expect(isPubliclyReadableVisibility("private")).toBe(false);
    expect(isPubliclyReadableVisibility("unlisted")).toBe(true);
    expect(
      normalizeAuthorProfile({
        displayName: "  Janzo  ",
        themes: [" books ", "", "memory"],
      })
    ).toMatchObject({
      displayName: "Janzo",
      themes: ["books", "memory"],
    });
  });

  it("creates public share records without private story state", () => {
    const record = buildPublicShareRecord("share-1", {
      story: makeStory(),
      sharedLayer: 2,
      visibility: "public",
      author: { displayName: "A Writer", bio: "Writes quietly." },
    });

    expect(record.id).toBe("share-1");
    expect(record.visibility).toBe("public");
    expect(record.author.displayName).toBe("A Writer");
    expect(record.language).toBe("en");
    expect(record.summary).toContain("Libraries feel alive");
    expect(record.chapters).toHaveLength(2);
    expect(JSON.stringify(record)).not.toContain("apiKey");
    expect(JSON.stringify(record)).not.toContain("writerMemory");
  });

  it("rejects private visibility for public share publishing", () => {
    expect(() =>
      assertPublishableShare({
        story: makeStory(),
        sharedLayer: 2,
        visibility: "private",
      })
    ).toThrow("Private books cannot be published");
  });
});
