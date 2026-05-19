import { describe, expect, it } from "vitest";
import {
  createBlankBookProject,
  executeWorkspaceAutomation,
  mergeWorkspaceAutomationResult,
} from "@/lib/services";

describe("workspace automation", () => {
  it("infers project positioning from an idea", async () => {
    const project = createBlankBookProject(
      "en",
      "en",
      "A reflective short book about modern loneliness"
    );

    const result = await executeWorkspaceAutomation({
      project,
      actionId: "infer-positioning",
      activeChapterId: project.chapters[0]?.id,
      lang: "en",
      llm: {
        async generate(prompt) {
          expect(prompt).toContain("Action: infer-positioning");
          return {
            content: JSON.stringify({
              workingTitle: "Rooms With Their Lights On",
              subtitle: "Notes on Modern Loneliness",
              genre: "essay",
              audience: "reflective urban readers",
              tone: "quiet, precise, warm",
              summary: "A short essay-book about loneliness as a modern habitat.",
              direction: "Move from private rooms to public rituals.",
            }),
            inputTokens: 10,
            outputTokens: 20,
          };
        },
      },
    });

    expect(result.project.title).toBe("Rooms With Their Lights On");
    expect(result.project.targetReader).toBe("reflective urban readers");
    expect(result.project.styleGuide.tone).toBe("quiet, precise, warm");
    expect(result.project.workflowState.completedStepIds).toContain(
      "idea-positioning"
    );
  });

  it("generates structure without deleting existing chapter prose", async () => {
    const project = createBlankBookProject("en", "en", "A book about bridges");
    project.chapters[0] = {
      ...project.chapters[0]!,
      content: "Existing first chapter prose.",
      status: "draft",
    };

    const result = await executeWorkspaceAutomation({
      project,
      actionId: "generate-structure",
      activeChapterId: project.chapters[0]?.id,
      lang: "en",
      llm: {
        async generate() {
          return {
            content: JSON.stringify({
              chapterCount: 3,
              pacing: "balanced",
              structure: "Opening, crossing, aftermath.",
              chapters: [
                { title: "The First Span", summary: "Introduce the bridge." },
                { title: "The Crossing", summary: "Follow the pressure." },
                { title: "After the River", summary: "Resolve the meaning." },
              ],
            }),
            inputTokens: 11,
            outputTokens: 21,
          };
        },
      },
    });

    expect(result.project.chapters).toHaveLength(3);
    expect(result.project.chapters[0]?.content).toBe("Existing first chapter prose.");
    expect(result.project.storyBible.structure).toContain("Opening");
    expect(result.project.workflowState.currentStepId).toBe("outline");
  });

  it("preserves extra existing chapters when AI returns a shorter structure", async () => {
    const project = createBlankBookProject("en", "en", "A book about bridges");
    project.chapters = [
      {
        ...project.chapters[0]!,
        id: "chapter-1",
        title: "Existing One",
        order: 1,
        content: "Existing first chapter prose.",
      },
      {
        ...project.chapters[0]!,
        id: "chapter-2",
        title: "Existing Two",
        order: 2,
        summary: "Keep this chapter.",
        content: "Existing second chapter prose.",
      },
      {
        ...project.chapters[0]!,
        id: "chapter-3",
        title: "Existing Three",
        order: 3,
        summary: "Keep this later chapter.",
        content: "Existing third chapter prose.",
      },
    ];
    project.activeChapterId = "chapter-1";

    const result = await executeWorkspaceAutomation({
      project,
      actionId: "generate-structure",
      activeChapterId: project.activeChapterId,
      lang: "en",
      llm: {
        async generate() {
          return {
            content: JSON.stringify({
              chapterCount: 2,
              pacing: "balanced",
              structure: "Opening and crossing.",
              chapters: [
                { title: "The First Span", summary: "Introduce the bridge." },
                { title: "The Crossing", summary: "Follow the pressure." },
              ],
            }),
            inputTokens: 11,
            outputTokens: 21,
          };
        },
      },
    });

    expect(result.project.chapters).toHaveLength(3);
    expect(result.project.chapters[2]?.id).toBe("chapter-3");
    expect(result.project.chapters[2]?.content).toBe("Existing third chapter prose.");
  });

  it("does not overwrite same-chapter edits made while automation is running", async () => {
    const project = createBlankBookProject("en", "en", "A book about maps");
    project.updatedAt = "2026-05-19T10:00:00.000Z";
    project.chapters[0] = {
      ...project.chapters[0]!,
      content: "Original prose.",
      updatedAt: "2026-05-19T10:00:00.000Z",
    };

    const result = await executeWorkspaceAutomation({
      project,
      actionId: "rewrite-chapter",
      activeChapterId: project.chapters[0]?.id,
      lang: "en",
      llm: {
        async generate() {
          return {
            content: "Generated replacement prose.",
            inputTokens: 9,
            outputTokens: 19,
          };
        },
      },
    });
    const latest = {
      ...project,
      title: "User renamed while AI ran",
      updatedAt: "2026-05-19T10:00:03.000Z",
      chapters: [
        {
          ...project.chapters[0]!,
          content: "User typed newer prose.",
          updatedAt: "2026-05-19T10:00:03.000Z",
        },
      ],
    };

    const merged = mergeWorkspaceAutomationResult(latest, result);

    expect(merged.title).toBe("User renamed while AI ran");
    expect(merged.chapters[0]?.content).toBe("User typed newer prose.");
    expect(merged.writerMemory.continuityNotes).toContain(
      "Generated replacement prose."
    );
  });

  it("adds generated assets to the workspace story graph", async () => {
    const project = createBlankBookProject("en", "en", "A library novel");

    const result = await executeWorkspaceAutomation({
      project,
      actionId: "suggest-assets",
      activeChapterId: project.chapters[0]?.id,
      lang: "en",
      llm: {
        async generate() {
          return {
            content: JSON.stringify({
              characters: [
                {
                  name: "Mara",
                  role: "Cartographer",
                  motivation: "Find the moving room.",
                  flaw: "Impatient",
                  arc: "Learns to wait.",
                },
              ],
              lore: [
                {
                  type: "location",
                  title: "The Moving Library",
                  body: "A room that appears between shelves.",
                },
              ],
              references: [],
              suggestions: ["Use the map as a recurring object."],
            }),
            inputTokens: 8,
            outputTokens: 18,
          };
        },
      },
    });

    expect(result.project.characters).toHaveLength(1);
    expect(result.project.storyGraph.nodes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: `character-${result.project.characters[0]?.id}` }),
        expect.objectContaining({ label: "The Moving Library" }),
      ])
    );
  });

  it("creates AI review reports from structured output", async () => {
    const project = createBlankBookProject("en", "en", "A book about gardens");

    const result = await executeWorkspaceAutomation({
      project,
      actionId: "run-style-review",
      activeChapterId: project.chapters[0]?.id,
      lang: "en",
      llm: {
        async generate() {
          return {
            content: JSON.stringify({
              title: "Style Review",
              summary: "The draft has generic transitions.",
              issues: [
                {
                  severity: "medium",
                  issue: "The chapter opens with a generic summary.",
                  suggestion: "Start with a concrete garden image.",
                },
              ],
            }),
            inputTokens: 12,
            outputTokens: 22,
          };
        },
      },
    });

    expect(result.project.reviewReports[0]?.type).toBe("style");
    expect(result.project.reviewReports[0]?.issues[0]?.issue).toContain(
      "generic summary"
    );
  });

  it("generates publishing metadata without changing export format", async () => {
    const project = createBlankBookProject("en", "en", "A book about paper boats");
    project.publishingMetadata.exportFormat = "epub";

    const result = await executeWorkspaceAutomation({
      project,
      actionId: "generate-publishing-package",
      activeChapterId: project.chapters[0]?.id,
      lang: "en",
      llm: {
        async generate() {
          return {
            content: JSON.stringify({
              subtitle: "A Small Manual for Drifting",
              description: "A gentle book about paper boats and memory.",
              introduction: "Begin with a folded edge.",
              authorNote: "Written as a quiet field note.",
              metadata: "themes: memory, water, craft",
              backCoverCopy: "A pocket-sized book for slow crossings.",
            }),
            inputTokens: 13,
            outputTokens: 23,
          };
        },
      },
    });

    expect(result.project.subtitle).toBe("A Small Manual for Drifting");
    expect(result.project.publishingMetadata.description).toContain("paper boats");
    expect(result.project.publishingMetadata.exportFormat).toBe("epub");
  });
});
