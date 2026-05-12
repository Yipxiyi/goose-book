import { describe, expect, it } from "vitest";
import {
  analyzeWorkspaceStructure,
  executeWorkspaceSkill,
  mergeWorkspaceSkillResult,
} from "@/lib/services/workspaceSkills";
import { createBookProjectFromStory } from "@/lib/services";
import type { Story } from "@/types";

function makeStory(): Story {
  return {
    id: "story-skill",
    createdAt: "2026-05-11T00:00:00.000Z",
    topic: "A library that moves at night",
    title: "The Moving Library",
    language: "en",
    layers: [
      {
        id: "layer-1",
        level: 2,
        codeName: "Gosling",
        title: "The Moving Library",
        content: "The room waits.",
        readTime: 60,
      },
    ],
    currentLayer: 2,
    narrativeStyle: "story",
    estimatedReadTime: 60,
    tags: [],
    curiosityLinks: [],
    isFavorited: false,
    readProgress: 0,
    sourceReferences: [],
    suggestedLayer: 2,
    feedback: [],
    chapters: [
      {
        id: "chapter-1",
        title: "First Door",
        order: 1,
        layerLevel: 2,
        anchor: "first-door",
        summary: "A quiet opening with no clear conflict.",
        content: "The room waits.",
      },
    ],
  };
}

describe("workspace skills", () => {
  it("runs a promptless prose skill against the active chapter", async () => {
    const project = createBookProjectFromStory(makeStory());
    project.activeChapterId = project.chapters[0]?.id;
    const generated = "The room waited with a brass hush and a door half-awake.";
    const calls: Array<{ prompt: string; system?: string }> = [];

    const result = await executeWorkspaceSkill({
      project,
      skillId: "humanize-prose",
      activeChapterId: project.activeChapterId,
      lang: "en",
      llm: {
        async generate(prompt, _maxTokens, system) {
          calls.push({ prompt, system });
          return { content: generated, inputTokens: 12, outputTokens: 14 };
        },
      },
    });

    expect(calls[0]?.prompt).toContain("Skill: Humanize Prose");
    expect(result.project.chapters[0]?.content).toBe(generated);
    expect(result.project.chapters[0]?.stage).toBe("humanization-pass");
    expect(result.usage.outputTokens).toBe(14);
  });

  it("stores structural skill output as continuity memory without replacing prose", async () => {
    const project = createBookProjectFromStory(makeStory());
    const result = await executeWorkspaceSkill({
      project,
      skillId: "fix-pacing",
      activeChapterId: project.chapters[0]?.id,
      lang: "en",
      llm: {
        async generate() {
          return {
            content: "Raise conflict before the midpoint and vary paragraph length.",
            inputTokens: 8,
            outputTokens: 10,
          };
        },
      },
    });

    expect(result.project.chapters[0]?.content).toBe("The room waits.");
    expect(result.project.writerMemory.continuityNotes).toContain("Raise conflict");
    expect(result.message).toContain("Fix Pacing");
  });

  it("detects lightweight structure issues before an AI pass", () => {
    const project = createBookProjectFromStory(makeStory());
    project.chapters = [
      {
        ...project.chapters[0]!,
        summary: "",
        content: "",
        status: "outline",
      },
    ];

    const issues = analyzeWorkspaceStructure(project);

    expect(issues.some((issue) => issue.type === "empty-chapter")).toBe(true);
    expect(issues.some((issue) => issue.type === "missing-conflict")).toBe(true);
  });

  it("does not treat negated conflict phrasing as a valid conflict signal", () => {
    const project = createBookProjectFromStory(makeStory());
    project.chapters[0] = {
      ...project.chapters[0]!,
      summary: "There is no clear conflict yet.",
      content: "Everyone agrees and waits.",
    };

    const issues = analyzeWorkspaceStructure(project);

    expect(issues.some((issue) => issue.type === "missing-conflict")).toBe(true);
  });

  it("merges a returned skill patch without dropping newer local edits", async () => {
    const project = createBookProjectFromStory(makeStory());
    project.updatedAt = "2026-05-11T10:00:00.000Z";
    project.chapters[0] = {
      ...project.chapters[0]!,
      updatedAt: "2026-05-11T10:00:00.005Z",
    };
    const result = await executeWorkspaceSkill({
      project,
      skillId: "humanize-prose",
      activeChapterId: project.chapters[0]?.id,
      lang: "en",
      llm: {
        async generate() {
          return {
            content: "Generated replacement prose.",
            inputTokens: 3,
            outputTokens: 4,
          };
        },
      },
    });
    const latest = {
      ...project,
      title: "User renamed while AI ran",
      storyBible: {
        ...project.storyBible,
        premise: "User changed premise while AI ran",
      },
    };

    const merged = mergeWorkspaceSkillResult(latest, result);

    expect(merged.title).toBe("User renamed while AI ran");
    expect(merged.storyBible.premise).toBe("User changed premise while AI ran");
    expect(merged.chapters[0]?.content).toBe("Generated replacement prose.");
  });

  it("does not replace same-chapter prose edited while a skill is running", async () => {
    const project = createBookProjectFromStory(makeStory());
    project.updatedAt = "2026-05-11T10:00:00.000Z";
    project.chapters[0] = {
      ...project.chapters[0]!,
      content: "Original prose.",
      updatedAt: "2026-05-11T10:00:00.000Z",
    };
    const result = await executeWorkspaceSkill({
      project,
      skillId: "humanize-prose",
      activeChapterId: project.chapters[0]?.id,
      lang: "en",
      llm: {
        async generate() {
          return {
            content: "Generated replacement prose.",
            inputTokens: 3,
            outputTokens: 4,
          };
        },
      },
    });
    const latest = {
      ...project,
      updatedAt: "2026-05-11T10:00:03.000Z",
      chapters: [
        {
          ...project.chapters[0]!,
          content: "User typed newer prose.",
          updatedAt: "2026-05-11T10:00:03.000Z",
        },
      ],
    };

    const merged = mergeWorkspaceSkillResult(latest, result);

    expect(merged.chapters[0]?.content).toBe("User typed newer prose.");
    expect(merged.writerMemory.continuityNotes).toContain("Generated replacement prose.");
  });
});
