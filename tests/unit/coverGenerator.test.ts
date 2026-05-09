import { describe, expect, it } from "vitest";
import { generateStoryCover } from "@/lib/services/coverGenerator";
import type { Story } from "@/types";

const BASE_STORY: Story = {
  id: "story-cover-test",
  createdAt: "2026-05-09T00:00:00.000Z",
  topic: "量子纠缠为什么奇怪",
  title: "量子纠缠为什么奇怪",
  language: "zh-CN",
  layers: [],
  currentLayer: 2,
  narrativeStyle: "story",
  estimatedReadTime: 120,
  tags: ["物理"],
  curiosityLinks: [],
  isFavorited: false,
  readProgress: 0,
  sourceReferences: [],
  suggestedLayer: 2,
  feedback: [],
};

describe("generateStoryCover", () => {
  it("creates two-color covers with a topic-aware icon", () => {
    const cover = generateStoryCover(BASE_STORY);

    expect(cover.palette).toHaveLength(2);
    expect(cover.icon).toBe("atom");
  });
});
