import type {
  ReadingHistoryEntry,
  Story,
  StoryBookmark,
  StoryReadingProgress,
  TokenUsageRecord,
} from "@/types";
import {
  getAllStories,
  getAllTokenUsage,
  getHistory,
  replaceHistory,
  replaceStories,
  replaceTokenUsage,
} from "@/lib/storage";
import { parseChaptersFromMarkdown } from "@/lib/markdown/chapterParser";
import { generateStoryCover } from "./coverGenerator";

const DEFAULT_READER_SETTINGS = {
  font: "system-serif" as const,
  lineHeight: 1.6 as const,
  letterSpacing: "normal" as const,
  textAlign: "left" as const,
};

function normalizeProgress(
  story: Story,
  progressByLayer?: Record<string, StoryReadingProgress>
): Record<string, StoryReadingProgress> {
  const normalized = { ...(progressByLayer ?? story.readingProgressByLayer) };
  const activeKey = String(story.currentLayer);

  if (!normalized[activeKey]) {
    normalized[activeKey] = {
      storyId: story.id,
      layerLevel: story.currentLayer,
      progress: story.readProgress ?? 0,
      updatedAt: story.lastReadAt ?? story.createdAt,
    };
  }

  return normalized;
}

function normalizeChapters(story: Story) {
  const parsedChapters = parseChaptersFromMarkdown(story.layers);
  const existing = story.chapters ?? [];
  const existingKeys = new Set(
    existing.map((chapter) => `${chapter.layerLevel}:${chapter.anchor}`)
  );
  const missing = parsedChapters.filter(
    (chapter) => !existingKeys.has(`${chapter.layerLevel}:${chapter.anchor}`)
  );

  return [...existing, ...missing].sort((left, right) =>
    left.layerLevel === right.layerLevel
      ? left.order - right.order
      : left.layerLevel - right.layerLevel
  );
}

export function normalizeStoryForStorage(story: Story): Story {
  const now = new Date().toISOString();
  const normalized: Story = {
    ...story,
    tags: story.tags ?? [],
    curiosityLinks: story.curiosityLinks ?? [],
    feedback: story.feedback ?? [],
    isFavorited: Boolean(story.isFavorited),
    readProgress: story.readProgress ?? 0,
    sourceReferences: story.sourceReferences ?? [],
    suggestedLayer: story.suggestedLayer ?? story.currentLayer ?? 1,
    shelfIds: story.shelfIds ?? [],
    graphNodeId: story.graphNodeId ?? story.id,
    updatedAt: story.updatedAt ?? story.lastReadAt ?? story.createdAt ?? now,
    readerSettings: story.readerSettings ?? DEFAULT_READER_SETTINGS,
  };
  return {
    ...normalized,
    cover: normalized.cover ?? generateStoryCover(normalized),
    chapters: normalizeChapters(normalized),
    bookmarks: normalized.bookmarks ?? [],
    readingProgressByLayer: normalizeProgress(normalized),
  };
}

function dedupeTokenUsage(records: TokenUsageRecord[]): TokenUsageRecord[] {
  const seen = new Set<string>();
  const deduped: TokenUsageRecord[] = [];

  for (const record of records) {
    const normalized: TokenUsageRecord = {
      ...record,
      mode: record.mode ?? "story",
      estimated: record.estimated ?? true,
      totalTokens:
        record.totalTokens || record.inputTokens + record.outputTokens,
    };
    const key = [
      normalized.storyId ?? "global",
      normalized.layerLevel ?? "all",
      normalized.mode,
      normalized.createdAt,
      normalized.totalTokens,
    ].join("|");

    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(normalized);
    }
  }

  return deduped;
}

function repairHistory(
  history: ReadingHistoryEntry[],
  storyById: Map<string, Story>
): ReadingHistoryEntry[] {
  return history
    .filter((entry) => storyById.has(entry.storyId))
    .map((entry) => {
      const story = storyById.get(entry.storyId)!;
      return {
        ...entry,
        title: story.title,
        topic: story.topic,
        currentLayer: story.currentLayer,
        readProgress: story.readProgress,
        estimatedReadTime: story.estimatedReadTime,
        narrativeStyle: story.narrativeStyle,
      };
    });
}

export async function repairStorageIntegrity(): Promise<{
  repairedStories: number;
  removedHistoryEntries: number;
  dedupedTokenRecords: number;
}> {
  const [stories, history, tokenUsage] = await Promise.all([
    getAllStories(),
    getHistory(),
    getAllTokenUsage(),
  ]);
  const normalizedStories = stories.map(normalizeStoryForStorage);
  const storyById = new Map(normalizedStories.map((story) => [story.id, story]));
  const repairedHistory = repairHistory(history, storyById);
  const repairedTokenUsage = dedupeTokenUsage(tokenUsage);

  await Promise.all([
    replaceStories(normalizedStories),
    replaceHistory(repairedHistory),
    replaceTokenUsage(repairedTokenUsage),
  ]);

  return {
    repairedStories: normalizedStories.filter(
      (story, index) => story !== stories[index]
    ).length,
    removedHistoryEntries: history.length - repairedHistory.length,
    dedupedTokenRecords: tokenUsage.length - repairedTokenUsage.length,
  };
}

export function upsertStoryBookmark(
  story: Story,
  bookmark: StoryBookmark
): Story {
  return normalizeStoryForStorage({
    ...story,
    bookmarks: [
      ...(story.bookmarks ?? []).filter((entry) => entry.id !== bookmark.id),
      bookmark,
    ],
    updatedAt: new Date().toISOString(),
  });
}

export function removeStoryBookmark(story: Story, bookmarkId: string): Story {
  return normalizeStoryForStorage({
    ...story,
    bookmarks: (story.bookmarks ?? []).filter((entry) => entry.id !== bookmarkId),
    updatedAt: new Date().toISOString(),
  });
}

export function updateStoryReadingProgress(
  story: Story,
  progress: StoryReadingProgress
): Story {
  return normalizeStoryForStorage({
    ...story,
    readProgress: Math.max(story.readProgress, progress.progress),
    lastReadAt: progress.updatedAt,
    readingProgressByLayer: {
      ...(story.readingProgressByLayer ?? {}),
      [String(progress.layerLevel)]: progress,
    },
    updatedAt: progress.updatedAt,
  });
}
