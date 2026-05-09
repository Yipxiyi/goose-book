import { describe, expect, it } from "vitest";
import {
  buildRabbitHoleRecommendations,
  buildStoryGraph,
  generateStoryShelves,
  mergeStoryShelves,
} from "@/lib/services";
import type { Story } from "@/types";

function makeStory(overrides: Partial<Story>): Story {
  return {
    id: "story-1",
    createdAt: "2026-05-09T00:00:00.000Z",
    topic: "为什么夜空是黑的",
    title: "为什么夜空是黑的",
    language: "zh-CN",
    layers: [
      {
        id: "layer-1",
        level: 2,
        codeName: "Gosling",
        title: "为什么夜空是黑的",
        content: "宇宙、光和时间的故事。",
        readTime: 120,
      },
    ],
    currentLayer: 2,
    narrativeStyle: "story",
    estimatedReadTime: 120,
    tags: ["宇宙", "科学", "光"],
    curiosityLinks: [],
    isFavorited: false,
    readProgress: 0,
    sourceReferences: [],
    suggestedLayer: 2,
    feedback: [],
    ...overrides,
  };
}

describe("story universe services", () => {
  it("clusters stories into system shelves and preserves manual shelves", () => {
    const stories = [
      makeStory({ id: "story-1" }),
      makeStory({
        id: "story-2",
        topic: "宇宙膨胀如何改变光",
        title: "宇宙膨胀如何改变光",
      }),
    ];
    const systemShelves = generateStoryShelves(stories);
    const merged = mergeStoryShelves(systemShelves, [
      {
        id: "user-night-sky",
        title: "Night Sky",
        storyIds: ["story-1"],
        generatedBy: "user",
        updatedAt: "2026-05-09T00:00:00.000Z",
      },
    ]);

    expect(systemShelves.some((shelf) => shelf.storyIds.includes("story-1"))).toBe(
      true
    );
    expect(merged.find((shelf) => shelf.id === "user-night-sky")?.storyIds).toEqual([
      "story-1",
    ]);
  });

  it("builds graph nodes from curiosity links", () => {
    const graph = buildStoryGraph([
      makeStory({
        id: "story-1",
        curiosityLinks: [
          {
            id: "link-1",
            fromStoryId: "story-1",
            toTopic: "宇宙膨胀如何改变光",
            linkText: "继续追光",
            relationType: "deeper-theory",
          },
        ],
      }),
    ], "story-1");

    expect(graph.rootStoryId).toBe("story-1");
    expect(graph.nodes.some((node) => node.active)).toBe(true);
    expect(graph.edges).toHaveLength(1);
  });

  it("recommends rabbit-hole paths from existing shelf neighbors only", () => {
    const base = makeStory({
      id: "story-1",
      curiosityLinks: [
        {
          id: "link-1",
          fromStoryId: "story-1",
          toTopic: "宇宙膨胀如何改变光",
          linkText: "继续追光",
          relationType: "deeper-theory",
        },
      ],
    });
    const neighbor = makeStory({
      id: "story-2",
      title: "光速为什么有限",
      topic: "光速为什么有限",
      tags: ["宇宙", "物理"],
    });
    const recommendations = buildRabbitHoleRecommendations(
      base,
      [base, neighbor],
      [{ id: "shelf", title: "Space", storyIds: ["story-1", "story-2"], generatedBy: "system", updatedAt: "2026-05-09T00:00:00.000Z" }],
      4
    );

    expect(recommendations.map((item) => item.title)).not.toContain(
      "宇宙膨胀如何改变光"
    );
    expect(recommendations.map((item) => item.title)).toContain("光速为什么有限");
  });
});
