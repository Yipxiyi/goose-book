import { describe, expect, it } from "vitest";
import { buildExploreInspirations } from "@/lib/services/exploreInspiration";
import type { Story } from "@/types";

const STORIES: Story[] = [
  {
    id: "story-1",
    createdAt: "2026-05-01T00:00:00.000Z",
    topic: "Why do migratory birds stay on course?",
    title: "Bird Navigation",
    language: "en",
    layers: [],
    currentLayer: 3,
    narrativeStyle: "story",
    estimatedReadTime: 480,
    tags: ["biology", "navigation", "nature"],
    curiosityLinks: [],
    isFavorited: true,
    readProgress: 1,
    sourceReferences: [],
    suggestedLayer: 3,
    feedback: [],
  },
];

describe("explore inspiration", () => {
  it("builds inspiration prompts from the same daily-curiosity topic pool", () => {
    const result = buildExploreInspirations({
      date: new Date("2026-05-07T00:00:00.000Z"),
      language: "en",
      stories: STORIES,
    });

    expect(result).toHaveLength(4);
    expect(result[0]?.topic).toBeTruthy();
    expect(result.some((topic) => topic.tags.includes("nature"))).toBe(true);
  });

  it("uses refresh salt to rotate the prompt set", () => {
    const first = buildExploreInspirations({
      date: new Date("2026-05-07T00:00:00.000Z"),
      language: "zh",
      salt: "a",
      stories: STORIES,
    });
    const second = buildExploreInspirations({
      date: new Date("2026-05-07T00:00:00.000Z"),
      language: "zh",
      salt: "b",
      stories: STORIES,
    });

    expect(first.map((topic) => topic.id)).not.toEqual(
      second.map((topic) => topic.id)
    );
  });
});
