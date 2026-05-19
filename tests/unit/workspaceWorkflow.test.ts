import { describe, expect, it } from "vitest";
import {
  createBlankBookProject,
  getRecommendedWorkflowActions,
  getWorkflowStepsForProject,
  normalizeBookProject,
  normalizeWorkspaceWorkflowState,
} from "@/lib/services";

describe("workspace workflow", () => {
  it("normalizes missing 0.18 workflow state for legacy projects", () => {
    const project = createBlankBookProject("en", "en", "A book about night trains");
    const legacyProject = {
      ...project,
      workflowState: undefined,
    };

    const normalized = normalizeBookProject(legacyProject as typeof project);

    expect(normalized.workflowState.currentStepId).toBe("idea-positioning");
    expect(normalized.workflowState.currentPhase).toBe("plan");
    expect(normalized.workflowState.completedStepIds).toEqual([]);
  });

  it("shows conditional workflow steps from genre and references", () => {
    const memoir = createBlankBookProject("en", "en", "A city memoir");
    memoir.genre = "memoir";
    memoir.generationSettings = {
      ...memoir.generationSettings,
      genre: "memoir",
    };
    const fiction = createBlankBookProject("en", "en", "A library novel");
    fiction.genre = "novel";
    fiction.generationSettings = {
      ...fiction.generationSettings,
      genre: "novel",
    };

    const memoirSteps = getWorkflowStepsForProject(memoir);
    const fictionSteps = getWorkflowStepsForProject(fiction);

    expect(memoirSteps.find((step) => step.id === "research")?.visible).toBe(true);
    expect(memoirSteps.find((step) => step.id === "fact-review")?.visible).toBe(true);
    expect(fictionSteps.find((step) => step.id === "assets")?.visible).toBe(true);
  });

  it("recommends the next action from missing project and chapter context", () => {
    const project = createBlankBookProject("en", "en", "A book about quiet maps");
    project.workflowState = normalizeWorkspaceWorkflowState(
      {
        currentPhase: "write",
        currentStepId: "drafting",
      },
      project
    );

    const actions = getRecommendedWorkflowActions(project, project.chapters[0]);

    expect(actions[0]?.id).toBe("infer-positioning");

    project.targetReader = "curious readers";
    project.storyBible.structure = "Chaptered journey";
    const draftActions = getRecommendedWorkflowActions(project, project.chapters[0]);

    expect(draftActions[0]?.id).toBe("draft-chapter");
  });
});
