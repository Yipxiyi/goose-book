import { describe, expect, it } from "vitest";
import {
  buildGooseHubDiscovery,
  calculateCompletionRate,
  calculateTrendingScore,
} from "@/lib/services";
import type { GooseHubEntryStats, GooseHubRegistryEntry } from "@/types";

function makeEntry(
  id: string,
  overrides: Partial<GooseHubRegistryEntry> = {}
): GooseHubRegistryEntry {
  return {
    id,
    shareId: id,
    title: `Book ${id}`,
    description: "A quiet public book.",
    coverUrl: `/api/shares/${id}/og`,
    author: {
      id: "author-1",
      displayName: "A Writer",
      bio: "",
      themes: ["memory"],
    },
    bundleUrl: `/api/shares/${id}`,
    shareUrl: `/share/${id}`,
    tags: ["knowledge-story", "memory"],
    genres: ["knowledge-story"],
    version: "0.13.0",
    language: "en",
    compatibilityVersion: "goose-book-bundle-v1",
    readingTime: 120,
    narrativeStyle: "story",
    remixPermission: "attribution-required",
    remixLineage: [],
    sourceHost: "goose-book",
    publishedAt: "2026-05-11T00:00:00.000Z",
    updatedAt: "2026-05-11T00:00:00.000Z",
    ...overrides,
  };
}

function makeStats(
  shareId: string,
  overrides: Partial<GooseHubEntryStats> = {}
): GooseHubEntryStats {
  return {
    shareId,
    reads: 0,
    completions: 0,
    saves: 0,
    shares: 0,
    updatedAt: "2026-05-11T00:00:00.000Z",
    ...overrides,
  };
}

describe("goosehub curation", () => {
  it("weights completion, saves, and shares above raw reads", () => {
    const quality = makeEntry("quality");
    const clicky = makeEntry("clicky");
    const qualityStats = makeStats("quality", {
      completions: 8,
      reads: 10,
      saves: 3,
      shares: 2,
    });
    const clickyStats = makeStats("clicky", {
      reads: 200,
    });

    expect(calculateCompletionRate(qualityStats)).toBe(0.8);
    expect(calculateTrendingScore(quality, qualityStats)).toBeGreaterThan(
      calculateTrendingScore(clicky, clickyStats)
    );
  });

  it("builds trending, editorial, genre, and theme sections", () => {
    const entries = [
      makeEntry("literary", { narrativeStyle: "poetic" }),
      makeEntry("experimental", { narrativeStyle: "experiment" }),
    ];
    const discovery = buildGooseHubDiscovery(entries, {
      literary: makeStats("literary", {
        completions: 2,
        reads: 3,
        saves: 2,
      }),
      experimental: makeStats("experimental", {
        completions: 1,
        reads: 2,
        shares: 2,
      }),
    });

    expect(discovery.trending).toHaveLength(2);
    expect(discovery.editorial.map((section) => section.id)).toContain(
      "experimental"
    );
    expect(discovery.editorial.map((section) => section.id)).toContain(
      "literary"
    );
    expect(discovery.genres[0]).toMatchObject({ label: "knowledge-story" });
    expect(discovery.themes[0]).toMatchObject({ label: "knowledge-story" });
  });
});
