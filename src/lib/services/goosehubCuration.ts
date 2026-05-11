import type {
  GooseHubDiscovery,
  GooseHubEntryStats,
  GooseHubRankedEntry,
  GooseHubRegistryEntry,
} from "@/types";

const EMPTY_STATS: GooseHubEntryStats = {
  shareId: "",
  reads: 0,
  completions: 0,
  saves: 0,
  shares: 0,
  updatedAt: "",
};

function resolveStats(
  entry: GooseHubRegistryEntry,
  statsByShareId: Record<string, GooseHubEntryStats>
): GooseHubEntryStats {
  return statsByShareId[entry.shareId] ?? {
    ...EMPTY_STATS,
    shareId: entry.shareId,
    updatedAt: entry.publishedAt,
  };
}

export function calculateCompletionRate(stats: GooseHubEntryStats): number {
  if (stats.reads <= 0) {
    return 0;
  }

  return Math.min(1, stats.completions / stats.reads);
}

export function calculateTrendingScore(
  entry: GooseHubRegistryEntry,
  stats: GooseHubEntryStats
): number {
  const ageHours = Math.max(
    1,
    (Date.now() - new Date(entry.publishedAt).getTime()) / 36e5
  );
  const recency = 1 / Math.sqrt(ageHours);
  const completionRate = calculateCompletionRate(stats);

  return (
    stats.completions * 5 +
    stats.saves * 4 +
    stats.shares * 3 +
    stats.reads * 0.2 +
    completionRate * 8 +
    recency
  );
}

function rankEntries(
  entries: GooseHubRegistryEntry[],
  statsByShareId: Record<string, GooseHubEntryStats>
): GooseHubRankedEntry[] {
  return entries
    .map((entry) => {
      const stats = resolveStats(entry, statsByShareId);

      return {
        entry,
        stats,
        score: calculateTrendingScore(entry, stats),
        completionRate: calculateCompletionRate(stats),
      };
    })
    .sort((left, right) => right.score - left.score);
}

function topLabels(entries: GooseHubRegistryEntry[], key: "genres" | "tags") {
  const counts = new Map<string, number>();
  entries.forEach((entry) => {
    entry[key].forEach((label) => {
      counts.set(label, (counts.get(label) ?? 0) + 1);
    });
  });

  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label))
    .slice(0, 12);
}

function byNarrativeStyle(
  ranked: GooseHubRankedEntry[],
  styles: string[]
): GooseHubRankedEntry[] {
  return ranked
    .filter((item) => styles.includes(item.entry.narrativeStyle))
    .slice(0, 6);
}

export function buildGooseHubDiscovery(
  entries: GooseHubRegistryEntry[],
  statsByShareId: Record<string, GooseHubEntryStats>
): GooseHubDiscovery {
  const newest = rankEntries(
    [...entries].sort((left, right) =>
      right.publishedAt.localeCompare(left.publishedAt)
    ),
    statsByShareId
  ).slice(0, 12);
  const trending = rankEntries(entries, statsByShareId).slice(0, 12);
  const hiddenGems = trending
    .filter((item) => item.stats.reads <= 10 && item.completionRate >= 0.5)
    .slice(0, 6);
  const experimental = byNarrativeStyle(trending, [
    "experiment",
    "dictionary",
    "timeTravel",
  ]);
  const literary = byNarrativeStyle(trending, ["poetic", "story"]).slice(0, 6);

  return {
    trending,
    newest,
    editorial: [
      {
        id: "weekly-picks",
        title: "Weekly Picks Preview",
        description: "A draft shelf based on stronger reader signals.",
        entries: trending.slice(0, 6),
      },
      {
        id: "experimental",
        title: "Experimental",
        description: "Algorithmically grouped unusual structures and formats.",
        entries: experimental,
      },
      {
        id: "literary",
        title: "Literary",
        description: "Prose-forward editions surfaced before human review.",
        entries: literary,
      },
      {
        id: "hidden-gems",
        title: "Hidden Gems",
        description: "Low-read books with better early completion signals.",
        entries: hiddenGems,
      },
    ].filter((section) => section.entries.length > 0),
    genres: topLabels(entries, "genres"),
    themes: topLabels(entries, "tags"),
  };
}
