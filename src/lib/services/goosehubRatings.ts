import type {
  GooseHubRating,
  GooseHubRatingSummary,
  GooseHubRatingValue,
} from "@/types";

const RATING_MARKER_START = "<!-- goose-book-rating";
const RATING_MARKER_END = "-->";

interface BuildGooseHubRatingBodyInput {
  rating: GooseHubRatingValue;
  shareId: string;
  title: string;
}

interface ParseGooseHubRatingInput {
  bodyText: string;
  commentId: string;
  createdAt: string;
  updatedAt?: string;
  authorLogin: string;
  url: string;
  viewerCanDelete: boolean;
  viewerCanUpdate: boolean;
}

export function buildGooseHubRatingBody({
  rating,
  shareId,
  title,
}: BuildGooseHubRatingBodyInput): string {
  const payload = JSON.stringify({
    version: 1,
    shareId,
    rating,
  });

  return `${RATING_MARKER_START} ${payload} ${RATING_MARKER_END}

Rated ${rating}/5 for "${title}".`;
}

function isRatingValue(value: unknown): value is GooseHubRatingValue {
  return (
    value === 1 || value === 2 || value === 3 || value === 4 || value === 5
  );
}

export function parseGooseHubRating(
  input: ParseGooseHubRatingInput
): GooseHubRating | null {
  const markerStart = input.bodyText.indexOf(RATING_MARKER_START);
  if (markerStart < 0) {
    return null;
  }

  const markerEnd = input.bodyText.indexOf(RATING_MARKER_END, markerStart);
  if (markerEnd < 0) {
    return null;
  }

  const rawPayload = input.bodyText
    .slice(markerStart + RATING_MARKER_START.length, markerEnd)
    .trim();

  try {
    const payload = JSON.parse(rawPayload) as {
      shareId?: unknown;
      rating?: unknown;
    };

    if (typeof payload.shareId !== "string" || !isRatingValue(payload.rating)) {
      return null;
    }

    return {
      id: input.commentId,
      shareId: payload.shareId,
      commentId: input.commentId,
      authorLogin: input.authorLogin,
      rating: payload.rating,
      createdAt: input.createdAt,
      updatedAt: input.updatedAt,
      url: input.url,
      viewerCanDelete: input.viewerCanDelete,
      viewerCanUpdate: input.viewerCanUpdate,
    };
  } catch {
    return null;
  }
}

function createEmptyDistribution(): Record<GooseHubRatingValue, number> {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
}

export function summarizeGooseHubRatings(
  ratings: GooseHubRating[],
  {
    shareId,
    viewerLogin,
  }: {
    shareId: string;
    viewerLogin?: string;
  }
): GooseHubRatingSummary {
  const latestByAuthor = new Map<string, GooseHubRating>();

  for (const rating of ratings.filter((item) => item.shareId === shareId)) {
    const previous = latestByAuthor.get(rating.authorLogin);
    const previousTime = previous
      ? Date.parse(previous.updatedAt ?? previous.createdAt)
      : 0;
    const nextTime = Date.parse(rating.updatedAt ?? rating.createdAt);

    if (!previous || nextTime >= previousTime) {
      latestByAuthor.set(rating.authorLogin, rating);
    }
  }

  const latestRatings = Array.from(latestByAuthor.values());
  const distribution = createEmptyDistribution();
  let total = 0;
  let updatedAt = "";

  for (const rating of latestRatings) {
    distribution[rating.rating] += 1;
    total += rating.rating;
    const timestamp = rating.updatedAt ?? rating.createdAt;
    if (!updatedAt || timestamp > updatedAt) {
      updatedAt = timestamp;
    }
  }

  return {
    shareId,
    average:
      latestRatings.length > 0
        ? Math.round((total / latestRatings.length) * 10) / 10
        : 0,
    count: latestRatings.length,
    distribution,
    viewerRating: viewerLogin ? latestByAuthor.get(viewerLogin) : undefined,
    updatedAt: updatedAt || new Date(0).toISOString(),
  };
}
