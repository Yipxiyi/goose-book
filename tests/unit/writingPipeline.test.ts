import { describe, expect, it } from "vitest";
import {
  buildAntiAIFlavorInstruction,
  buildWritingPipelinePrompt,
  countWorkspaceReadableUnits,
  createBookProjectFromStory,
  createWorkspaceVersionSnapshot,
  deleteBookChapter,
  duplicateBookChapter,
  createStoryFromBookProject,
  createWorkspaceQualityReport,
  createBlankBookProject,
  getWritingGenreStrategy,
  moveBookChapter,
  normalizeBookProject,
  restoreWorkspaceVersionSnapshot,
  syncOutlineWithChapters,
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
    expect(project.outline).toHaveLength(2);
    expect(project.skillDock.length).toBeGreaterThan(0);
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

  it("counts readable units for spaced and CJK manuscript text", () => {
    expect(countWorkspaceReadableUnits("A quiet map opens again.")).toBe(5);
    expect(countWorkspaceReadableUnits("你好世界新内容")).toBe(7);
    expect(countWorkspaceReadableUnits("你好 world 2026")).toBe(4);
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

  it("normalizes legacy workspace drafts and supports chapter operations", () => {
    const project = createBookProjectFromStory(makeStory());
    const legacyProject = {
      ...project,
      outline: undefined,
      characters: undefined,
      lore: undefined,
      storyGraph: undefined,
      skillDock: undefined,
      versionHistory: undefined,
    };

    const normalized = normalizeBookProject(legacyProject as typeof project);
    const projectWithCustomOutline = {
      ...normalized,
      outline: [
        ...normalized.outline,
        {
          id: "part-1",
          type: "part" as const,
          title: "Part One",
          summary: "Custom structure",
          order: 0,
          updatedAt: "2026-05-11T00:00:00.000Z",
        },
      ],
    };
    const duplicated = duplicateBookChapter(
      projectWithCustomOutline,
      normalized.chapters[0]!.id,
      "en"
    );
    const moved = moveBookChapter(duplicated, duplicated.chapters[1]!.id, "down");
    const deleted = deleteBookChapter(moved, moved.chapters[0]!.id, "en");

    expect(normalized.outline).toHaveLength(2);
    expect(duplicated.chapters).toHaveLength(3);
    expect(duplicated.chapters[1]?.title).toBe("Survey Copy");
    expect(moved.chapters.map((chapter) => chapter.order)).toEqual([1, 2, 3]);
    expect(deleted.chapters).toHaveLength(2);
    expect(deleted.outline.some((node) => node.id === "part-1")).toBe(true);
  });

  it("keeps dynamic outline aligned with chapter edits", () => {
    const project = createBookProjectFromStory(makeStory());
    const renamed = syncOutlineWithChapters({
      ...project,
      chapters: project.chapters.map((chapter) =>
        chapter.id === project.chapters[0]!.id
          ? {
              ...chapter,
              title: "New Survey",
              summary: "A renamed goal",
            }
          : chapter
      ),
    });

    expect(
      renamed.outline.find((node) => node.chapterId === project.chapters[0]!.id)
    ).toMatchObject({
      title: "New Survey",
      summary: "A renamed goal",
    });
  });

  it("captures and restores workspace version snapshots", () => {
    const project = createBookProjectFromStory(makeStory());
    project.generationSettings = {
      ...project.generationSettings,
      pacing: "lyrical",
      creativity: 0.8,
    };
    project.activeChapterId = project.chapters[1]?.id;
    const snapshot = createWorkspaceVersionSnapshot(project, "Before edit");
    const edited = {
      ...project,
      title: "Edited title",
      generationSettings: {
        ...project.generationSettings,
        pacing: "page-turner" as const,
        creativity: 0.1,
      },
      activeChapterId: project.chapters[0]?.id,
      chapters: [
        {
          ...project.chapters[0]!,
          title: "Edited chapter",
        },
      ],
    };

    const restored = restoreWorkspaceVersionSnapshot(edited, snapshot);

    expect(snapshot.label).toBe("Before edit");
    expect(restored.title).toBe(project.title);
    expect(restored.chapters[0]?.title).toBe("Survey");
    expect(restored.generationSettings.pacing).toBe("lyrical");
    expect(restored.generationSettings.creativity).toBe(0.8);
    expect(restored.activeChapterId).toBe(project.chapters[1]?.id);
  });

  it("normalizes 0.17 workspace fields and creates quality reports", () => {
    const project = createBookProjectFromStory(makeStory());
    const legacyProject = {
      ...project,
      status: undefined,
      targetReader: undefined,
      writingGoal: undefined,
      styleGuide: undefined,
      references: undefined,
      reviewReports: undefined,
      publishingMetadata: undefined,
    };
    const normalized = normalizeBookProject(legacyProject as typeof project);
    const report = createWorkspaceQualityReport(normalized, "publishing", "en");
    const story = createStoryFromBookProject({
      ...normalized,
      references: [
        {
          id: "ref-1",
          kind: "link",
          title: "Tunnel notes",
          body: "Reference note",
          sourceUrl: "https://example.com/tunnel",
          updatedAt: "2026-05-13T00:00:00.000Z",
        },
      ],
    });

    expect(normalized.status).toBe("planning");
    expect(normalized.styleGuide.avoid).toContain("Avoid robotic transitions");
    expect(normalized.publishingMetadata.exportFormat).toBe("markdown");
    expect(report.type).toBe("publishing");
    expect(report.status).toBe("open");
    expect(report.issues.some((issue) => issue.status === "open")).toBe(true);
    expect(story.sourceReferences).toEqual(["https://example.com/tunnel"]);
  });

  it("creates blank projects from an idea prompt", () => {
    const project = createBlankBookProject(
      "en",
      "en",
      "A short book about coffee culture"
    );

    expect(project.title).toBe("A short book about coffee culture");
    expect(project.topic).toBe("A short book about coffee culture");
    expect(project.writingGoal).toBe("A short book about coffee culture");
    expect(project.storyBible.premise).toBe("A short book about coffee culture");
    expect(project.publishingMetadata.description).toBe(
      "A short book about coffee culture"
    );
  });
});
