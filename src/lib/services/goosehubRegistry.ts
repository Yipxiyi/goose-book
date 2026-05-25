import { normalizeRemixPermission } from "@/lib/services/publishing";
import type {
  GooseHubRegistryEntry,
  PublicAuthorProfile,
  PublicShareRecord,
} from "@/types";

const REGISTRY_VERSION = "0.12.0";
const COMPATIBILITY_VERSION = "goose-book-bundle-v1";
const DESCRIPTION_LIMIT = 220;

function stripMarkdown(value: string): string {
  return value
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/[#>*_\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncateDescription(value: string): string {
  if (value.length <= DESCRIPTION_LIMIT) {
    return value;
  }

  return `${value.slice(0, DESCRIPTION_LIMIT - 1).trim()}...`;
}

function normalizeTags(values: string[]): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 16)
    )
  );
}

function normalizeRegistryAuthor(author: PublicAuthorProfile): PublicAuthorProfile {
  return {
    id: author.id,
    displayName: author.displayName,
    bio: author.bio,
    themes: author.themes,
  };
}

export function isRegistryVisibleShare(record: PublicShareRecord): boolean {
  return record.visibility === "public" && !record.revokedAt;
}

export function buildRegistryEntryFromShare(
  record: PublicShareRecord
): GooseHubRegistryEntry | null {
  if (!isRegistryVisibleShare(record)) {
    return null;
  }

  const description =
    truncateDescription(stripMarkdown(record.summary)) ||
    "A public Goose Book reading edition.";
  const tags = normalizeTags([
    record.genre,
    record.narrativeStyle,
    ...record.author.themes,
  ]);

  return {
    id: record.id,
    shareId: record.id,
    title: record.title,
    subtitle: record.subtitle,
    description,
    cover: record.cover,
    coverUrl: record.publicationCover?.coverUrl ?? `/api/shares/${record.id}/og`,
    publicationCover: record.publicationCover,
    comments: record.comments,
    ratings: record.ratings,
    ratingSummary: record.ratingSummary,
    author: normalizeRegistryAuthor(record.author),
    bundleUrl: `/api/shares/${record.id}`,
    shareUrl: `/share/${record.id}`,
    tags,
    genres: normalizeTags([record.genre]),
    version: REGISTRY_VERSION,
    language: record.language ?? "en",
    compatibilityVersion: COMPATIBILITY_VERSION,
    readingTime: record.readingTime,
    narrativeStyle: record.narrativeStyle,
    remixPermission: normalizeRemixPermission(
      record.remixPermission,
      record.visibility
    ),
    remixLineage: record.remixAttribution?.lineage ?? [],
    sharedUniverse: record.sharedUniverse,
    sourceHost: "goose-book",
    publishedAt: record.publishedAt,
    updatedAt: record.revokedAt ?? record.publishedAt,
  };
}

export function validateRegistryEntry(entry: GooseHubRegistryEntry): string[] {
  const errors: string[] = [];

  if (!entry.title.trim()) {
    errors.push("Registry entry title is required.");
  }
  if (!entry.author.displayName.trim()) {
    errors.push("Registry entry author is required.");
  }
  if (!entry.bundleUrl.trim()) {
    errors.push("Registry entry bundle URL is required.");
  }
  if (!entry.shareUrl.trim()) {
    errors.push("Registry entry share URL is required.");
  }
  if (!entry.compatibilityVersion.trim()) {
    errors.push("Registry entry compatibility version is required.");
  }

  return errors;
}

export function searchRegistryEntries(
  entries: GooseHubRegistryEntry[],
  query: string
): GooseHubRegistryEntry[] {
  const normalizedQuery = query.trim().toLowerCase();
  const sortedEntries = [...entries].sort((left, right) =>
    right.publishedAt.localeCompare(left.publishedAt)
  );

  if (!normalizedQuery) {
    return sortedEntries;
  }

  return sortedEntries.filter((entry) => {
    const haystack = [
      entry.title,
      entry.subtitle ?? "",
      entry.description,
      entry.author.displayName,
      entry.language,
      ...entry.tags,
      ...entry.genres,
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}
