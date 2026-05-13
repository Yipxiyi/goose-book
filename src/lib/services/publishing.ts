import { parseChaptersFromLayer } from "@/lib/markdown/chapterParser";
import type {
  BookVisibility,
  OpenPublishingGovernance,
  PublicAuthorProfile,
  PublicShareChapter,
  PublicShareRecord,
  RemixAttribution,
  RemixPermission,
  SharedUniverseMetadata,
  Story,
} from "@/types";

export interface PublishStoryInput {
  story: Story;
  sharedLayer: number;
  visibility?: BookVisibility;
  author?: Partial<PublicAuthorProfile>;
  remixPermission?: RemixPermission;
  remixAttribution?: RemixAttribution;
  sharedUniverse?: Partial<SharedUniverseMetadata>;
}

const DEFAULT_AUTHOR: PublicAuthorProfile = {
  id: "local-author",
  displayName: "Goose Book Author",
  bio: "",
  themes: [],
};

const VISIBILITY_VALUES: BookVisibility[] = ["private", "unlisted", "public"];
const REMIX_PERMISSION_VALUES: RemixPermission[] = [
  "no-remix",
  "remix-allowed",
  "attribution-required",
  "shared-universe-allowed",
];

export function normalizeVisibility(value?: string): BookVisibility {
  return VISIBILITY_VALUES.includes(value as BookVisibility)
    ? (value as BookVisibility)
    : "unlisted";
}

export function normalizeRemixPermission(
  value?: string,
  visibility: BookVisibility = "unlisted"
): RemixPermission {
  if (REMIX_PERMISSION_VALUES.includes(value as RemixPermission)) {
    return value as RemixPermission;
  }

  return visibility === "public" ? "attribution-required" : "no-remix";
}

export function isPubliclyReadableVisibility(
  visibility: BookVisibility
): boolean {
  return visibility === "unlisted" || visibility === "public";
}

export function normalizeAuthorProfile(
  author?: Partial<PublicAuthorProfile>
): PublicAuthorProfile {
  const displayName = author?.displayName?.trim() || DEFAULT_AUTHOR.displayName;
  const themes = (author?.themes ?? [])
    .map((theme) => theme.trim())
    .filter(Boolean)
    .slice(0, 8);

  return {
    id: author?.id?.trim() || DEFAULT_AUTHOR.id,
    displayName,
    avatarDataUrl: author?.avatarDataUrl,
    bio: author?.bio?.trim() ?? "",
    themes,
  };
}

export function normalizeSharedUniverse(
  metadata?: Partial<SharedUniverseMetadata>
): SharedUniverseMetadata | undefined {
  if (!metadata?.enabled) {
    return undefined;
  }

  return {
    enabled: true,
    loreSummary: metadata.loreSummary?.trim() ?? "",
    worldConstraints: metadata.worldConstraints?.trim() ?? "",
    contributionMode: metadata.contributionMode ?? "guided",
  };
}

function createGovernanceHooks(): OpenPublishingGovernance {
  return {
    reportCount: 0,
    manualReviewState: "none",
    copyrightDispute: {
      status: "none",
    },
  };
}

function stripInlineMarkdown(value: string): string {
  return value
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/[#>*_\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildShareSummary(
  story: Story,
  targetLayer: Story["layers"][number]
): string {
  const eggLayer = story.layers.find((layer) => layer.level === 1);
  const summary =
    story.subtitle?.trim() ||
    targetLayer.keyTakeaway?.trim() ||
    eggLayer?.keyTakeaway?.trim();

  if (summary) {
    return stripInlineMarkdown(summary).slice(0, 220);
  }

  const topic = story.topic.trim();
  if (story.language.startsWith("zh")) {
    return topic && topic !== story.title
      ? `围绕「${topic}」展开的公开阅读版本。`
      : "这是一份来自 Goose Book 的公开阅读版本。";
  }

  return topic && topic !== story.title
    ? `A public reading edition about ${topic}.`
    : "A public reading edition from Goose Book.";
}

export function buildPublicShareRecord(
  id: string,
  input: PublishStoryInput
): PublicShareRecord {
  const targetLayer =
    input.story.layers.find((layer) => layer.level === input.sharedLayer) ??
    input.story.layers[0];
  const chapters = parseChaptersFromLayer(targetLayer).map(
    (chapter): PublicShareChapter => ({
      id: chapter.id,
      title: chapter.title,
      order: chapter.order,
      content: chapter.content ?? "",
      estimatedReadTime: chapter.estimatedReadTime ?? targetLayer.readTime,
    })
  );
  const now = new Date().toISOString();
  const visibility = normalizeVisibility(input.visibility);
  const sharedUniverse = normalizeSharedUniverse(
    input.sharedUniverse ?? input.story.sharedUniverse
  );
  const remixPermission = sharedUniverse
    ? "shared-universe-allowed"
    : normalizeRemixPermission(
    input.remixPermission ?? input.story.remixPermission,
    visibility
  );

  return {
    id,
    storyId: input.story.id,
    title: input.story.title,
    subtitle: input.story.subtitle,
    summary: buildShareSummary(input.story, targetLayer),
    sharedLayer: targetLayer.level,
    content: targetLayer.content,
    chapters,
    narrativeStyle: input.story.narrativeStyleName ?? input.story.narrativeStyle,
    genre: "knowledge-story",
    language: input.story.language,
    readingTime: targetLayer.readTime,
    visibility,
    author: normalizeAuthorProfile(input.author),
    cover: input.story.cover,
    remixPermission,
    remixAttribution: input.remixAttribution ?? input.story.remixAttribution,
    sharedUniverse,
    governance: createGovernanceHooks(),
    sourceUrl: input.story.sourceUrl,
    sourceTitle: input.story.sourceTitle,
    sourceSite: input.story.sourceSite,
    generatedAt: input.story.createdAt,
    publishedAt: now,
    createdAt: now,
  };
}

export function assertPublishableShare(input: PublishStoryInput): void {
  if (!input.story?.id || !input.story.title || input.story.layers.length === 0) {
    throw new Error("Story is not publishable.");
  }
  if (normalizeVisibility(input.visibility) === "private") {
    throw new Error("Private books cannot be published as public share pages.");
  }
}
