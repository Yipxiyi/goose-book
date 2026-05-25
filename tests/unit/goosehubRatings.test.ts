import { describe, expect, it } from "vitest";
import {
  buildGooseHubRatingBody,
  parseGooseHubRating,
  summarizeGooseHubRatings,
} from "@/lib/services/goosehubRatings";
import type { GooseHubRating } from "@/types";

function makeRating(overrides: Partial<GooseHubRating> = {}): GooseHubRating {
  return {
    id: "comment-1",
    shareId: "gbk_123",
    commentId: "comment-1",
    authorLogin: "reader",
    rating: 5,
    createdAt: "2026-05-26T00:00:00.000Z",
    url: "https://github.com/owner/repo/discussions/1#discussioncomment-1",
    viewerCanDelete: false,
    viewerCanUpdate: false,
    ...overrides,
  };
}

describe("goosehub ratings", () => {
  it("serializes and parses GitHub Discussion rating markers", () => {
    const body = buildGooseHubRatingBody({
      rating: 4,
      shareId: "gbk_123",
      title: "The Living Library",
    });

    expect(body).toContain("<!-- goose-book-rating");
    expect(body).toContain("\"rating\":4");

    expect(
      parseGooseHubRating({
        bodyText: body,
        commentId: "comment-1",
        createdAt: "2026-05-26T00:00:00.000Z",
        authorLogin: "reader",
        url: "https://github.com/owner/repo/discussions/1#discussioncomment-1",
        viewerCanDelete: true,
        viewerCanUpdate: true,
      })
    ).toMatchObject({
      shareId: "gbk_123",
      commentId: "comment-1",
      authorLogin: "reader",
      rating: 4,
      viewerCanDelete: true,
      viewerCanUpdate: true,
    });
  });

  it("aggregates the latest rating per GitHub user", () => {
    const summary = summarizeGooseHubRatings(
      [
        makeRating({
          authorLogin: "reader-a",
          rating: 2,
          createdAt: "2026-05-26T00:00:00.000Z",
        }),
        makeRating({
          id: "comment-2",
          commentId: "comment-2",
          authorLogin: "reader-a",
          rating: 5,
          createdAt: "2026-05-26T01:00:00.000Z",
          viewerCanDelete: true,
          viewerCanUpdate: true,
        }),
        makeRating({
          id: "comment-3",
          commentId: "comment-3",
          authorLogin: "reader-b",
          rating: 4,
          createdAt: "2026-05-26T00:30:00.000Z",
        }),
      ],
      { shareId: "gbk_123", viewerLogin: "reader-a" }
    );

    expect(summary).toEqual({
      shareId: "gbk_123",
      average: 4.5,
      count: 2,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
      viewerRating: expect.objectContaining({
        authorLogin: "reader-a",
        rating: 5,
      }),
      updatedAt: "2026-05-26T01:00:00.000Z",
    });
  });
});
