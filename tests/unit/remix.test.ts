import { describe, expect, it } from "vitest";
import {
  buildRemixAttribution,
  canForkPublicShare,
  createBookProjectFromPublicShare,
} from "@/lib/services";
import type { PublicShareRecord } from "@/types";

function makeShare(
  overrides: Partial<PublicShareRecord> = {}
): PublicShareRecord {
  return {
    id: "share-1",
    storyId: "story-1",
    title: "The Living Library",
    subtitle: "A quiet essay",
    summary: "Libraries feel alive because memory keeps moving.",
    sharedLayer: 2,
    content: "## Arrival\n\nA reader enters quietly.",
    chapters: [
      {
        id: "chapter-1",
        title: "Arrival",
        order: 1,
        content: "A reader enters quietly.",
        estimatedReadTime: 60,
      },
    ],
    narrativeStyle: "poetic",
    genre: "knowledge-story",
    language: "en",
    readingTime: 120,
    visibility: "public",
    remixPermission: "attribution-required",
    author: {
      id: "author-1",
      displayName: "A Writer",
      bio: "Writes about memory.",
      themes: ["memory"],
    },
    governance: {
      reportCount: 0,
      manualReviewState: "none",
      copyrightDispute: { status: "none" },
    },
    generatedAt: "2026-05-11T00:00:00.000Z",
    publishedAt: "2026-05-11T01:00:00.000Z",
    createdAt: "2026-05-11T01:00:00.000Z",
    ...overrides,
  };
}

describe("remix", () => {
  it("enforces public remix permissions", () => {
    expect(canForkPublicShare(makeShare())).toBe(true);
    expect(canForkPublicShare(makeShare({ remixPermission: "no-remix" }))).toBe(
      false
    );
    expect(canForkPublicShare(makeShare({ visibility: "unlisted" }))).toBe(
      false
    );
    expect(
      canForkPublicShare(makeShare({ revokedAt: "2026-05-11T02:00:00.000Z" }))
    ).toBe(false);
  });

  it("preserves attribution and creates a local workspace project", () => {
    const record = makeShare({
      sharedUniverse: {
        enabled: true,
        loreSummary: "A library that remembers every reader.",
        worldConstraints: "Keep the library quiet and strange.",
        contributionMode: "guided",
      },
    });
    const project = createBookProjectFromPublicShare(record, "perspective-shift");

    expect(project.title).toBe("The Living Library Remix");
    expect(project.chapters).toHaveLength(1);
    expect(project.remixAttribution).toMatchObject({
      originalAuthor: "A Writer",
      sourceBookTitle: "The Living Library",
      sourceShareId: "share-1",
      remixType: "perspective-shift",
    });
    expect(project.remixAttribution?.lineage[0]).toMatchObject({
      shareId: "share-1",
      authorName: "A Writer",
    });
    expect(project.storyBible.worldNotes).toContain("library");
    expect(project.writerMemory.voiceNotes).toContain("A Writer");
  });

  it("extends existing lineage instead of replacing it", () => {
    const attribution = buildRemixAttribution(
      makeShare({
        remixAttribution: {
          originalAuthor: "Original",
          sourceBookTitle: "Earlier Remix",
          sourceShareId: "share-0",
          sourceUrl: "/share/share-0",
          forkedAt: "2026-05-10T00:00:00.000Z",
          remixType: "prose-rewrite",
          lineage: [
            {
              shareId: "share-0",
              title: "Original Book",
              authorName: "Original",
              sourceUrl: "/share/share-0",
              forkedAt: "2026-05-10T00:00:00.000Z",
            },
          ],
        },
      }),
      "translation-remix",
      "2026-05-11T03:00:00.000Z"
    );

    expect(attribution.originalAuthor).toBe("Original");
    expect(attribution.lineage).toHaveLength(2);
    expect(attribution.lineage[1]).toMatchObject({
      shareId: "share-1",
      remixType: "translation-remix",
    });
  });
});
