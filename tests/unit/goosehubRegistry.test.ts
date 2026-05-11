import { describe, expect, it } from "vitest";
import {
  buildRegistryEntryFromShare,
  searchRegistryEntries,
  validateRegistryEntry,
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
    summary:
      "# The Living Library\n\nLibraries feel alive because memory keeps moving.",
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
      avatarDataUrl: "data:image/png;base64,private-profile-blob",
      bio: "Writes about memory.",
      themes: ["Memory", "Cities"],
    },
    generatedAt: "2026-05-11T00:00:00.000Z",
    publishedAt: "2026-05-11T01:00:00.000Z",
    createdAt: "2026-05-11T01:00:00.000Z",
    governance: {
      reportCount: 0,
      manualReviewState: "none",
      copyrightDispute: { status: "none" },
    },
    ...overrides,
  };
}

describe("goosehub registry", () => {
  it("builds metadata-only entries from public shares", () => {
    const entry = buildRegistryEntryFromShare(makeShare());

    expect(entry).toMatchObject({
      id: "share-1",
      bundleUrl: "/api/shares/share-1",
      shareUrl: "/share/share-1",
      language: "en",
      version: "0.12.0",
      compatibilityVersion: "goose-book-bundle-v1",
      remixPermission: "attribution-required",
    });
    expect(entry?.description).toContain("Libraries feel alive");
    expect(entry?.tags).toContain("memory");
    expect(JSON.stringify(entry)).not.toContain("private-profile-blob");
    expect(JSON.stringify(entry)).not.toContain("content");
    expect(JSON.stringify(entry)).not.toContain("writerMemory");
    expect(validateRegistryEntry(entry!)).toEqual([]);
  });

  it("keeps unlisted and revoked shares out of the registry", () => {
    expect(
      buildRegistryEntryFromShare(makeShare({ visibility: "unlisted" }))
    ).toBeNull();
    expect(
      buildRegistryEntryFromShare(
        makeShare({ revokedAt: "2026-05-11T02:00:00.000Z" })
      )
    ).toBeNull();
  });

  it("searches title, author, tags, genre, and language", () => {
    const library = buildRegistryEntryFromShare(makeShare())!;
    const clock = buildRegistryEntryFromShare(
      makeShare({
        id: "share-2",
        author: {
          id: "author-2",
          displayName: "Clock Maker",
          bio: "",
          themes: ["mechanism"],
        },
        summary: "A patient look at gears, hands, springs, and timekeeping.",
        title: "Inside Old Clocks",
      })
    )!;

    expect(searchRegistryEntries([library, clock], "clock")).toHaveLength(1);
    expect(searchRegistryEntries([library, clock], "memory")).toHaveLength(1);
    expect(searchRegistryEntries([library, clock], "en")).toHaveLength(2);
  });
});
