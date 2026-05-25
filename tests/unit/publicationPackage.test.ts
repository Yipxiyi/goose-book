import { describe, expect, it } from "vitest";
import {
  buildPublicationPackage,
  scanPublicationSafety,
} from "@/lib/services";
import { createBookProjectFromStory } from "@/lib/services";
import type { Story } from "@/types";

function makeStory(): Story {
  return {
    id: "story-1",
    createdAt: "2026-05-25T00:00:00.000Z",
    topic: "Why do libraries feel alive?",
    title: "The Living Library",
    subtitle: "A quiet essay about shelves",
    language: "en",
    layers: [
      {
        id: "layer-1",
        level: 1,
        codeName: "Egg",
        title: "The Living Library",
        content: "Libraries feel alive because memory keeps moving through them.",
        readTime: 1,
      },
      {
        id: "layer-2",
        level: 2,
        codeName: "Gosling",
        title: "The Living Library",
        content:
          "## Arrival\n\nA reader enters quietly.\n\n## Stacks\n\nThe shelves answer in paper.",
        readTime: 2,
      },
    ],
    currentLayer: 2,
    narrativeStyle: "poetic",
    estimatedReadTime: 120,
    tags: ["essay", "memory"],
    curiosityLinks: [],
    isFavorited: false,
    readProgress: 0,
    sourceReferences: [],
    suggestedLayer: 2,
    feedback: [],
  };
}

describe("publication package", () => {
  it("generates required GitHub publication files from a story", () => {
    const pkg = buildPublicationPackage({
      source: { story: makeStory() },
      visibility: "public",
      repoOwner: "janzo",
      repoName: "goose-book-the-living-library",
      author: {
        displayName: "Janzo",
        githubLogin: "janzo",
        githubUrl: "https://github.com/janzo",
      },
      appVersion: "0.20.0",
      publishedAt: "2026-05-25T00:00:00.000Z",
      license: "all-rights-reserved",
    });

    expect(pkg.shareId).toMatch(/^gbk_/);
    expect(pkg.files.map((file) => file.path)).toEqual(
      expect.arrayContaining([
        "README.md",
        "goose-book.json",
        "metadata.json",
        "book.md",
        "cover.svg",
        "chapters/001-arrival.md",
        "chapters/002-stacks.md",
      ])
    );
    expect(pkg.manifest).toMatchObject({
      schemaVersion: "goose-book-publication-v1",
      title: "The Living Library",
      visibility: "public",
      source: { appVersion: "0.20.0" },
      author: { githubLogin: "janzo" },
    });
    expect(pkg.metadata).toMatchObject({
      title: "The Living Library",
      tags: ["essay", "memory"],
      bundleUrl: "https://github.com/janzo/goose-book-the-living-library",
    });
    expect(pkg.files.find((file) => file.path === "book.md")?.content).toContain(
      "A reader enters quietly."
    );
  });

  it("excludes private workspace fields from BookProject packages", () => {
    const project = createBookProjectFromStory(makeStory());
    const pkg = buildPublicationPackage({
      source: {
        bookProject: {
          ...project,
          writerMemory: {
            voiceNotes: "SECRET VOICE MEMORY",
            continuityNotes: "PRIVATE CONTINUITY",
            stylePreferences: "Do not publish",
            updatedAt: "2026-05-25T00:00:00.000Z",
          },
          reviewReports: [
            {
              id: "review-1",
              type: "publishing",
              title: "Private review",
              summary: "PRIVATE REVIEW REPORT",
              issues: [],
              status: "open",
              createdAt: "2026-05-25T00:00:00.000Z",
              updatedAt: "2026-05-25T00:00:00.000Z",
            },
          ],
        },
      },
      visibility: "unlisted",
      repoOwner: "janzo",
      repoName: "goose-book-the-living-library",
      author: {
        displayName: "Janzo",
        githubLogin: "janzo",
        githubUrl: "https://github.com/janzo",
      },
      appVersion: "0.20.0",
      publishedAt: "2026-05-25T00:00:00.000Z",
      license: "all-rights-reserved",
    });

    const serialized = JSON.stringify(pkg);
    expect(serialized).not.toContain("SECRET VOICE MEMORY");
    expect(serialized).not.toContain("PRIVATE REVIEW REPORT");
    expect(serialized).not.toContain("writerMemory");
    expect(serialized).not.toContain("reviewReports");
  });
});

describe("publication safety", () => {
  it("detects sensitive public publishing markers", () => {
    const warnings = scanPublicationSafety(
      "Contact me at writer@example.com. API key sk-proj-1234567890abcdef. This is a private draft do not publish."
    );

    expect(warnings.map((warning) => warning.kind)).toEqual(
      expect.arrayContaining(["email", "api-key", "private-marker"])
    );
  });
});
