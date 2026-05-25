import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createGitHubDiscussion,
  parseGitHubDiscussionUrl,
} from "@/lib/server/githubDiscussions";

describe("github discussions", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("parses GitHub Discussion URLs", () => {
    expect(
      parseGitHubDiscussionUrl(
        "https://github.com/janzo/goose-book/discussions/12"
      )
    ).toEqual({
      owner: "janzo",
      repo: "goose-book",
      discussionNumber: 12,
    });

    expect(parseGitHubDiscussionUrl("https://github.com/janzo/goose-book")).toBeNull();
  });

  it("creates a Discussion through GitHub GraphQL", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            repository: {
              id: "R_kwDORepo",
              discussionCategories: {
                nodes: [{ id: "DIC_kwDOAnnouncements", name: "Announcements" }],
              },
            },
          },
        })
      )
    ).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            createDiscussion: {
              discussion: {
                id: "D_kwDO123",
                number: 9,
                url: "https://github.com/janzo/goose-book/discussions/9",
              },
            },
          },
        })
      )
    );

    await expect(
      createGitHubDiscussion({
        accessToken: "token",
        owner: "janzo",
        repo: "goose-book",
        title: "Comments for The Living Library",
        body: "Reader comments for Goose Book.",
      })
    ).resolves.toEqual({
      id: "D_kwDO123",
      number: 9,
      url: "https://github.com/janzo/goose-book/discussions/9",
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("throws a clear error when Discussions are not enabled", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            repository: {
              id: "R_kwDORepo",
              discussionCategories: { nodes: [] },
            },
          },
        })
      )
    );

    await expect(
      createGitHubDiscussion({
        accessToken: "token",
        owner: "janzo",
        repo: "goose-book",
        title: "Comments for The Living Library",
        body: "Reader comments for Goose Book.",
      })
    ).rejects.toThrow("GitHub Discussions are not enabled");
  });
});
