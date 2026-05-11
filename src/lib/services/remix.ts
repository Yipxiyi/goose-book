import { v4 as uuid } from "uuid";
import type {
  BookChapterDraft,
  BookProject,
  NarrativeStyle,
  PublicShareRecord,
  RemixAttribution,
  RemixLineageItem,
  RemixPermission,
  RemixType,
  WritingGenre,
} from "@/types";
import { normalizeBookProject } from "./writingPipeline";

const REMIXABLE_PERMISSIONS: RemixPermission[] = [
  "remix-allowed",
  "attribution-required",
  "shared-universe-allowed",
];

const WRITING_GENRES: WritingGenre[] = [
  "novel",
  "memoir",
  "essay",
  "biography",
  "travel-journal",
  "philosophy-notebook",
  "children-story",
  "literary-fiction",
];
const SYSTEM_NARRATIVE_STYLES: NarrativeStyle[] = [
  "story",
  "detective",
  "timeTravel",
  "conversation",
  "experiment",
  "poetic",
  "dictionary",
  "casual",
];

export function isRemixAllowed(permission?: RemixPermission): boolean {
  return REMIXABLE_PERMISSIONS.includes(permission ?? "no-remix");
}

export function canForkPublicShare(record: PublicShareRecord): boolean {
  return (
    record.visibility === "public" &&
    !record.revokedAt &&
    isRemixAllowed(record.remixPermission)
  );
}

function normalizeWritingGenre(
  genre: PublicShareRecord["genre"]
): WritingGenre {
  return WRITING_GENRES.includes(genre as WritingGenre)
    ? (genre as WritingGenre)
    : "essay";
}

function normalizeNarrativeStyle(value: string): NarrativeStyle | undefined {
  if (
    SYSTEM_NARRATIVE_STYLES.includes(value as NarrativeStyle) ||
    value.startsWith("custom:")
  ) {
    return value as NarrativeStyle;
  }

  return undefined;
}

function lineageItemFromRecord(
  record: PublicShareRecord,
  remixType: RemixType,
  forkedAt: string
): RemixLineageItem {
  return {
    shareId: record.id,
    title: record.title,
    authorId: record.author.id,
    authorName: record.author.displayName,
    sourceUrl: `/share/${record.id}`,
    remixType,
    forkedAt,
  };
}

export function buildRemixAttribution(
  record: PublicShareRecord,
  remixType: RemixType,
  forkedAt = new Date().toISOString()
): RemixAttribution {
  const existingLineage = record.remixAttribution?.lineage ?? [];
  const sourceItem = lineageItemFromRecord(record, remixType, forkedAt);

  return {
    originalAuthor:
      record.remixAttribution?.originalAuthor ?? record.author.displayName,
    sourceBookTitle: record.title,
    sourceShareId: record.id,
    sourceRegistryEntryId: record.visibility === "public" ? record.id : undefined,
    sourceUrl: `/share/${record.id}`,
    forkedAt,
    remixType,
    lineage: [...existingLineage, sourceItem].slice(-12),
  };
}

function chaptersFromShare(record: PublicShareRecord): BookChapterDraft[] {
  const now = new Date().toISOString();
  const chapters =
    record.chapters.length > 0
      ? record.chapters
      : [
          {
            id: `${record.id}-chapter-1`,
            title: record.title,
            order: 1,
            content: record.content,
            estimatedReadTime: record.readingTime,
          },
        ];

  return chapters.map((chapter, index) => ({
    id: uuid(),
    title: chapter.title || `Chapter ${index + 1}`,
    order: chapter.order ?? index + 1,
    status: chapter.content ? "draft" : "outline",
    stage: chapter.content ? "draft-writing" : "chapter-outline",
    summary: "",
    content: chapter.content ?? "",
    updatedAt: now,
  }));
}

export function createBookProjectFromPublicShare(
  record: PublicShareRecord,
  remixType: RemixType
): BookProject {
  if (!canForkPublicShare(record)) {
    throw new Error("This edition is not open for remixing.");
  }

  const now = new Date().toISOString();
  const genre = normalizeWritingGenre(record.genre);
  const chapters = chaptersFromShare(record);
  const attribution = buildRemixAttribution(record, remixType, now);
  const universeNotes = record.sharedUniverse
    ? [
        record.sharedUniverse.loreSummary,
        record.sharedUniverse.worldConstraints,
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  return normalizeBookProject({
    id: uuid(),
    title: `${record.title} Remix`,
    subtitle: record.subtitle,
    topic: record.title,
    language: record.language,
    cover: record.cover,
    genre,
    chapters,
    storyBible: {
      premise: record.summary,
      structure: chapters
        .map((chapter) => `${chapter.order}. ${chapter.title}`)
        .join("\n"),
      characters: [],
      worldNotes: universeNotes,
      narrativeRules:
        "Preserve visible attribution to the source edition. Transform the work through a meaningful new angle instead of duplicating it.",
      timeline: "",
    },
    writerMemory: {
      voiceNotes: `Remix source: ${record.title} by ${record.author.displayName}.`,
      continuityNotes: attribution.lineage
        .map((item) => `${item.title} by ${item.authorName}`)
        .join(" -> "),
      stylePreferences:
        "Make a clear derivative work with authored changes, not a copy.",
      updatedAt: now,
    },
    remixAttribution: attribution,
    remixPermission: "no-remix",
    sharedUniverse: record.sharedUniverse,
    generationSettings: {
      genre,
      tone: "warm, curious, authored",
      pacing: "balanced",
      creativity: remixType === "translation-remix" ? 0.45 : 0.7,
      dialogueDensity: 0.25,
      characterDensity: remixType === "perspective-shift" ? 0.55 : 0.35,
      narrativeStyle: normalizeNarrativeStyle(record.narrativeStyle),
    },
    activeChapterId: chapters[0]?.id,
    createdAt: now,
    updatedAt: now,
  });
}
