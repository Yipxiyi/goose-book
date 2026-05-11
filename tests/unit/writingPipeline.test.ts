import { describe, expect, it } from "vitest";
import {
  buildAntiAIFlavorInstruction,
  buildWritingPipelinePrompt,
  createBookProjectFromStory,
  createStoryFromBookProject,
  getWritingGenreStrategy,
} from "@/lib/services";
import type { Story } from "@/types";

function makeStory(): Story {
  return {
    id: "story-1",
    createdAt: "2026-05-11T00:00:00.000Z",
    topic: "How do tunnels get built?",
    title: "How do tunnels get built?",
    subtitle: "A journey underground",
    language: "en",
    layers: [
      {
        id: "layer-1",
        level: 2,
        codeName: "Gosling",
        title: "How do tunnels get built?",
        content: "## Survey\n\nWorkers read the ground.\n\n## Dig\n\nMachines move slowly.",
        readTime: 120,
      },
    ],
    currentLayer: 2,
    narrativeStyle: "story",
    estimatedReadTime: 120,
    tags: ["engineering"],
    curiosityLinks: [],
    isFavorited: false,
    readProgress: 0,
    sourceReferences: [],
    suggestedLayer: 2,
    feedback: [],
    chapters: [
      {
        id: "chapter-layer-1-2-1-survey",
        title: "Survey",
        order: 1,
        layerLevel: 2,
        anchor: "survey",
        content: "## Survey\n\nWorkers read the ground.",
      },
      {
        id: "chapter-layer-1-2-2-dig",
        title: "Dig",
        order: 2,
        layerLevel: 2,
        anchor: "dig",
        content: "## Dig\n\nMachines move slowly.",
      },
    ],
  };
}

describe("writing pipeline", () => {
  it("creates a book project from an existing story", () => {
    const project = createBookProjectFromStory(makeStory());

    expect(project.sourceStoryId).toBe("story-1");
    expect(project.title).toBe("How do tunnels get built?");
    expect(project.chapters).toHaveLength(2);
    expect(project.storyBible.premise).toBe("A journey underground");
    expect(project.generationSettings.narrativeStyle).toBe("story");
  });

  it("builds genre-aware prompts with anti-AI-flavor rules", () => {
    const project = createBookProjectFromStory(makeStory());
    const prompt = buildWritingPipelinePrompt(project, "humanization-pass");

    expect(getWritingGenreStrategy("children-story").dialogueRatio).toBe("medium");
    expect(prompt).toContain("Stage: Humanization Pass");
    expect(prompt).toContain("Avoid robotic transitions");
    expect(buildAntiAIFlavorInstruction()).toContain("authorial voice");
  });

  it("creates publishable stories from remix workspace projects", () => {
    const project = createBookProjectFromStory(makeStory());
    project.remixAttribution = {
      originalAuthor: "A Writer",
      sourceBookTitle: "The Source",
      sourceShareId: "share-1",
      sourceUrl: "/share/share-1",
      forkedAt: "2026-05-11T00:00:00.000Z",
      remixType: "prose-rewrite",
      lineage: [
        {
          shareId: "share-1",
          title: "The Source",
          authorName: "A Writer",
          sourceUrl: "/share/share-1",
          forkedAt: "2026-05-11T00:00:00.000Z",
        },
      ],
    };

    const story = createStoryFromBookProject(project);

    expect(story.id).toBe(`workspace-${project.id}`);
    expect(story.layers[0].content).toContain("## Survey");
    expect(story.remixAttribution?.sourceShareId).toBe("share-1");
    expect(story.parentStoryId).toBe("story-1");
  });
});
