import { describe, expect, it } from "vitest";
import {
  buildDefaultPublicationRepoName,
  buildGitHubRepoNameConflictFallback,
  buildGitHubPublicationRecord,
  normalizeGitHubRepoName,
} from "@/lib/services";
import type { PublishToGitHubResult } from "@/types";

describe("github publishing helpers", () => {
  it("normalizes repository names for GitHub publishing", () => {
    expect(normalizeGitHubRepoName("  My Quiet Book!!!  ")).toBe("my-quiet-book");
    expect(buildDefaultPublicationRepoName("Tea & Memory")).toBe(
      "goose-book-tea-memory"
    );
    expect(normalizeGitHubRepoName("")).toBe("goose-book");
    expect(
      buildGitHubRepoNameConflictFallback("goose-book-tea", "gbk_abcdef123456")
    ).toBe("goose-book-tea-123456");
  });

  it("builds local publication records from a publish result", () => {
    const result: PublishToGitHubResult = {
      shareId: "gbk_123",
      repoUrl: "https://github.com/janzo/goose-book-tea",
      rawManifestUrl:
        "https://raw.githubusercontent.com/janzo/goose-book-tea/main/goose-book.json",
      rawBookUrl:
        "https://raw.githubusercontent.com/janzo/goose-book-tea/main/book.md",
      commitSha: "abc123",
      publishedAt: "2026-05-25T00:00:00.000Z",
      githubOwner: "janzo",
      githubRepo: "goose-book-tea",
      githubBranch: "main",
    };

    expect(
      buildGitHubPublicationRecord({
        result,
        title: "Tea",
        visibility: "public",
        localStoryId: "story-1",
      })
    ).toMatchObject({
      id: "gbk_123",
      localStoryId: "story-1",
      status: "published",
      githubRepo: "goose-book-tea",
      rawBookUrl:
        "https://raw.githubusercontent.com/janzo/goose-book-tea/main/book.md",
    });
  });
});
