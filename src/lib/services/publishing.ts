import { parseChaptersFromLayer } from "@/lib/markdown/chapterParser";
import type {
  BookVisibility,
  PublicAuthorProfile,
  PublicShareChapter,
  PublicShareRecord,
  Story,
} from "@/types";

export interface PublishStoryInput {
  story: Story;
  sharedLayer: number;
  visibility?: BookVisibility;
  author?: Partial<PublicAuthorProfile>;
}

const DEFAULT_AUTHOR: PublicAuthorProfile = {
  id: "local-author",
  displayName: "Goose Book Author",
  bio: "",
  themes: [],
};

const VISIBILITY_VALUES: BookVisibility[] = ["private", "unlisted", "public"];

export function normalizeVisibility(value?: string): BookVisibility {
  return VISIBILITY_VALUES.includes(value as BookVisibility)
    ? (value as BookVisibility)
    : "unlisted";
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

export function buildPublicShareRecord(
  id: string,
  input: PublishStoryInput
): PublicShareRecord {
  const targetLayer =
    input.story.layers.find((layer) => layer.level === input.sharedLayer) ??
    input.story.layers[0];
  const eggLayer =
    input.story.layers.find((layer) => layer.level === 1) ?? targetLayer;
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

  return {
    id,
    storyId: input.story.id,
    title: input.story.title,
    subtitle: input.story.subtitle,
    summary: eggLayer.content,
    sharedLayer: targetLayer.level,
    content: targetLayer.content,
    chapters,
    narrativeStyle: input.story.narrativeStyleName ?? input.story.narrativeStyle,
    genre: "knowledge-story",
    language: input.story.language,
    readingTime: targetLayer.readTime,
    visibility: normalizeVisibility(input.visibility),
    author: normalizeAuthorProfile(input.author),
    cover: input.story.cover,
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
