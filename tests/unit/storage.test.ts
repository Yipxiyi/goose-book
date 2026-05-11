// @vitest-environment jsdom

import {
  getAllStories,
  getBookProjects,
  getHistory,
  getStorageMode,
  getTokenUsageByPeriod,
  saveBookProject,
  saveHistory,
  saveStory,
  saveTokenUsage,
} from "@/lib/storage";
import { createBlankBookProject } from "@/lib/services";
import type { Story } from "@/types";

const STORY: Story = {
  id: "story-1",
  createdAt: new Date().toISOString(),
  topic: "为什么桥能承重？",
  title: "桥为什么不会塌",
  language: "zh-CN",
  layers: [],
  currentLayer: 2,
  narrativeStyle: "story",
  estimatedReadTime: 120,
  tags: [],
  curiosityLinks: [],
  isFavorited: false,
  readProgress: 0,
  sourceReferences: [],
  suggestedLayer: 2,
};

describe("storage service fallback", () => {
  it("falls back to browser storage and persists stories, history, and token usage", async () => {
    const mode = await getStorageMode();
    expect(["localstorage", "memory"]).toContain(mode);

    await saveStory(STORY);
    await saveHistory({
      storyId: STORY.id,
      topic: STORY.topic,
      title: STORY.title,
      language: STORY.language,
      currentLayer: STORY.currentLayer,
      readProgress: 0.25,
      visitedAt: new Date().toISOString(),
      estimatedReadTime: STORY.estimatedReadTime,
      narrativeStyle: STORY.narrativeStyle,
    });
    await saveTokenUsage({
      provider: "openai",
      model: "gpt-4o-mini",
      storyId: STORY.id,
      layerLevel: 2,
      mode: "story",
      inputTokens: 10,
      outputTokens: 20,
      totalTokens: 30,
      estimatedCost: 0.0001,
      estimated: false,
      createdAt: new Date().toISOString(),
    });

    await expect(getAllStories()).resolves.toHaveLength(1);
    await expect(getHistory()).resolves.toHaveLength(1);
    await expect(getTokenUsageByPeriod("day")).resolves.toHaveLength(1);
  });

  it("does not let older book project snapshots overwrite newer drafts", async () => {
    const project = createBlankBookProject("en", "en");
    const newerProject = {
      ...project,
      title: "Newer draft",
      updatedAt: "2026-05-11T10:00:00.000Z",
    };
    const olderProject = {
      ...project,
      title: "Older draft",
      updatedAt: "2026-05-11T09:00:00.000Z",
    };

    await saveBookProject(newerProject);
    await saveBookProject(olderProject);

    await expect(getBookProjects()).resolves.toMatchObject([
      { id: project.id, title: "Newer draft" },
    ]);
  });
});
