import { v4 as uuid } from "uuid";
import type {
  BookChapterDraft,
  BookProject,
  WorkspaceCharacterProfile,
  WorkspaceLoreEntry,
  WorkspaceQualityPassType,
  WorkspaceReferenceAsset,
  WorkspaceReviewIssue,
  WorkspaceReviewReport,
  WorkspaceStoryGraphNode,
  WorkspaceWorkflowActionId,
  WorkspaceWorkflowRunResult,
  WorkspaceWorkflowStepId,
  WritingGenre,
} from "@/types";
import {
  createWorkspaceQualityReport,
  syncOutlineWithChapters,
  touchBookProject,
} from "./writingPipeline";
import {
  getWorkflowStepPhase,
  markWorkflowStepComplete,
  normalizeWorkspaceWorkflowState,
} from "./workspaceWorkflow";

export interface WorkspaceAutomationLLM {
  generate(
    prompt: string,
    maxTokens?: number,
    systemPrompt?: string
  ): Promise<{ content: string; inputTokens: number; outputTokens: number }>;
}

export interface WorkspaceAutomationInput {
  actionId: WorkspaceWorkflowActionId;
  project: BookProject;
  activeChapterId?: string;
  lang: "zh" | "en";
  llm: WorkspaceAutomationLLM;
}

export interface WorkspaceAutomationResult {
  project: BookProject;
  baseProject: BookProject;
  actionId: WorkspaceWorkflowActionId;
  stepId: WorkspaceWorkflowStepId;
  message: string;
  rawOutput: string;
  affectedChapterId?: string;
  baseChapterUpdatedAt?: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
}

const ACTION_STEP_MAP: Record<
  WorkspaceWorkflowActionId,
  WorkspaceWorkflowStepId
> = {
  "infer-positioning": "idea-positioning",
  "refine-idea": "idea-positioning",
  "generate-structure": "structure-planning",
  "rebalance-pacing": "structure-planning",
  "generate-outline": "outline",
  "suggest-assets": "assets",
  "draft-chapter": "drafting",
  "continue-writing": "drafting",
  "rewrite-chapter": "drafting",
  "humanize-prose": "style-review",
  "run-structural-review": "structural-review",
  "run-style-review": "style-review",
  "run-fact-review": "fact-review",
  "run-proofreading": "proofreading",
  "generate-publishing-package": "publishing-package",
  "export-book": "export",
  "publish-goosehub": "goosehub-publish",
};

const NEXT_STEP_MAP: Partial<Record<WorkspaceWorkflowStepId, WorkspaceWorkflowStepId>> = {
  "idea-positioning": "structure-planning",
  "research": "structure-planning",
  "structure-planning": "outline",
  outline: "drafting",
  assets: "drafting",
  drafting: "chapter-workflow",
  "chapter-workflow": "structural-review",
  "structural-review": "style-review",
  "style-review": "proofreading",
  "fact-review": "proofreading",
  proofreading: "publishing-package",
  "publishing-package": "export",
  export: "goosehub-publish",
};

const REVIEW_ACTIONS: Partial<
  Record<WorkspaceWorkflowActionId, WorkspaceQualityPassType>
> = {
  "run-structural-review": "structure",
  "run-style-review": "style",
  "run-fact-review": "fact",
  "run-proofreading": "proofreading",
};

export async function executeWorkspaceAutomation({
  actionId,
  project,
  activeChapterId,
  lang,
  llm,
}: WorkspaceAutomationInput): Promise<WorkspaceAutomationResult> {
  const stepId = ACTION_STEP_MAP[actionId];
  const response = await llm.generate(
    buildAutomationPrompt(project, actionId, activeChapterId, lang),
    2400,
    buildAutomationSystemPrompt(actionId)
  );
  const output = response.content.trim();
  const parsed = parseJsonObject(output);
  const affectedChapter = getActiveAutomationChapter(project, activeChapterId);
  const nextProject = applyAutomationOutput({
    project,
    actionId,
    stepId,
    activeChapterId,
    lang,
    output,
    parsed,
  });

  return {
    project: nextProject,
    baseProject: project,
    actionId,
    stepId,
    message:
      lang === "zh"
        ? `${getActionLabel(actionId, lang)} 已完成`
        : `${getActionLabel(actionId, lang)} complete`,
    rawOutput: output,
    affectedChapterId: isChapterWritingAction(actionId)
      ? affectedChapter?.id
      : undefined,
    baseChapterUpdatedAt: affectedChapter?.updatedAt,
    usage: {
      inputTokens: response.inputTokens,
      outputTokens: response.outputTokens,
    },
  };
}

export function mergeWorkspaceAutomationResult(
  latestProject: BookProject,
  result: WorkspaceAutomationResult
): BookProject {
  if (isChapterWritingAction(result.actionId) && result.affectedChapterId) {
    return mergeChapterWritingResult(latestProject, result);
  }

  if (isStructureAction(result.actionId)) {
    return touchBookProject(
      syncOutlineWithChapters({
        ...latestProject,
        status: result.project.status,
        chapters: mergeStructureChapters(
          latestProject,
          result.baseProject,
          result.project
        ),
        activeChapterId: latestProject.activeChapterId ?? result.project.activeChapterId,
        storyBible: {
          ...latestProject.storyBible,
          structure: keepConcurrentStringEdit(
            latestProject.storyBible.structure,
            result.baseProject.storyBible.structure,
            result.project.storyBible.structure
          ),
        },
        generationSettings: {
          ...latestProject.generationSettings,
          pacing: keepConcurrentValueEdit(
            latestProject.generationSettings.pacing,
            result.baseProject.generationSettings.pacing,
            result.project.generationSettings.pacing
          ),
        },
        workflowState: mergeWorkflowState(latestProject, result),
      })
    );
  }

  if (result.actionId === "suggest-assets") {
    return mergeAssetResult(latestProject, result);
  }

  if (REVIEW_ACTIONS[result.actionId]) {
    const baseReportIds = new Set(
      result.baseProject.reviewReports.map((report) => report.id)
    );
    const generatedReports = result.project.reviewReports.filter(
      (report) => !baseReportIds.has(report.id)
    );

    return touchBookProject({
      ...latestProject,
      status: result.project.status,
      reviewReports: [...generatedReports, ...latestProject.reviewReports].slice(0, 20),
      workflowState: mergeWorkflowState(latestProject, result),
    });
  }

  if (result.actionId === "generate-publishing-package") {
    return touchBookProject({
      ...latestProject,
      status: result.project.status,
      subtitle: keepConcurrentOptionalStringEdit(
        latestProject.subtitle,
        result.baseProject.subtitle,
        result.project.subtitle
      ),
      publishingMetadata: {
        ...latestProject.publishingMetadata,
        subtitleSuggestion: keepConcurrentOptionalStringEdit(
          latestProject.publishingMetadata.subtitleSuggestion,
          result.baseProject.publishingMetadata.subtitleSuggestion,
          result.project.publishingMetadata.subtitleSuggestion
        ),
        description: keepConcurrentStringEdit(
          latestProject.publishingMetadata.description,
          result.baseProject.publishingMetadata.description,
          result.project.publishingMetadata.description
        ),
        introduction: keepConcurrentStringEdit(
          latestProject.publishingMetadata.introduction,
          result.baseProject.publishingMetadata.introduction,
          result.project.publishingMetadata.introduction
        ),
        authorNote: keepConcurrentOptionalStringEdit(
          latestProject.publishingMetadata.authorNote,
          result.baseProject.publishingMetadata.authorNote,
          result.project.publishingMetadata.authorNote
        ),
        metadataNotes: keepConcurrentOptionalStringEdit(
          latestProject.publishingMetadata.metadataNotes,
          result.baseProject.publishingMetadata.metadataNotes,
          result.project.publishingMetadata.metadataNotes
        ),
        backCoverText: keepConcurrentStringEdit(
          latestProject.publishingMetadata.backCoverText,
          result.baseProject.publishingMetadata.backCoverText,
          result.project.publishingMetadata.backCoverText
        ),
        updatedAt: new Date().toISOString(),
      },
      workflowState: mergeWorkflowState(latestProject, result),
    });
  }

  if (result.actionId === "infer-positioning" || result.actionId === "refine-idea") {
    return touchBookProject({
      ...latestProject,
      title: keepConcurrentStringEdit(
        latestProject.title,
        result.baseProject.title,
        result.project.title
      ),
      subtitle: keepConcurrentOptionalStringEdit(
        latestProject.subtitle,
        result.baseProject.subtitle,
        result.project.subtitle
      ),
      genre: keepConcurrentValueEdit(
        latestProject.genre,
        result.baseProject.genre,
        result.project.genre
      ),
      targetReader: keepConcurrentOptionalStringEdit(
        latestProject.targetReader,
        result.baseProject.targetReader,
        result.project.targetReader
      ),
      writingGoal: keepConcurrentOptionalStringEdit(
        latestProject.writingGoal,
        result.baseProject.writingGoal,
        result.project.writingGoal
      ),
      storyBible: {
        ...latestProject.storyBible,
        premise: keepConcurrentStringEdit(
          latestProject.storyBible.premise,
          result.baseProject.storyBible.premise,
          result.project.storyBible.premise
        ),
        narrativeRules: keepConcurrentStringEdit(
          latestProject.storyBible.narrativeRules,
          result.baseProject.storyBible.narrativeRules,
          result.project.storyBible.narrativeRules
        ),
      },
      styleGuide: {
        ...latestProject.styleGuide,
        tone: keepConcurrentStringEdit(
          latestProject.styleGuide.tone,
          result.baseProject.styleGuide.tone,
          result.project.styleGuide.tone
        ),
        updatedAt: new Date().toISOString(),
      },
      generationSettings: {
        ...latestProject.generationSettings,
        genre: keepConcurrentValueEdit(
          latestProject.generationSettings.genre,
          result.baseProject.generationSettings.genre,
          result.project.generationSettings.genre
        ),
        tone: keepConcurrentStringEdit(
          latestProject.generationSettings.tone,
          result.baseProject.generationSettings.tone,
          result.project.generationSettings.tone
        ),
      },
      workflowState: mergeWorkflowState(latestProject, result),
    });
  }

  return touchBookProject({
    ...latestProject,
    workflowState: mergeWorkflowState(latestProject, result),
  });
}

function applyAutomationOutput({
  project,
  actionId,
  stepId,
  activeChapterId,
  lang,
  output,
  parsed,
}: {
  project: BookProject;
  actionId: WorkspaceWorkflowActionId;
  stepId: WorkspaceWorkflowStepId;
  activeChapterId?: string;
  lang: "zh" | "en";
  output: string;
  parsed: Record<string, unknown> | null;
}): BookProject {
  let nextProject = project;

  if (actionId === "infer-positioning" || actionId === "refine-idea") {
    nextProject = applyPositioningResult(project, parsed, output);
  } else if (
    actionId === "generate-structure" ||
    actionId === "rebalance-pacing" ||
    actionId === "generate-outline"
  ) {
    nextProject = applyStructureResult(project, parsed, output, lang);
  } else if (actionId === "suggest-assets") {
    nextProject = applyAssetSuggestions(project, parsed, output, lang, stepId);
  } else if (
    actionId === "draft-chapter" ||
    actionId === "continue-writing" ||
    actionId === "rewrite-chapter" ||
    actionId === "humanize-prose"
  ) {
    nextProject = applyChapterWritingResult(
      project,
      actionId,
      activeChapterId,
      output
    );
  } else if (REVIEW_ACTIONS[actionId]) {
    nextProject = applyReviewResult(
      project,
      REVIEW_ACTIONS[actionId],
      parsed,
      output,
      lang
    );
  } else if (actionId === "generate-publishing-package") {
    nextProject = applyPublishingPackage(project, parsed, output);
  }

  return touchBookProject(advanceWorkflow(nextProject, stepId, actionId, lang));
}

function applyPositioningResult(
  project: BookProject,
  parsed: Record<string, unknown> | null,
  output: string
): BookProject {
  if (!parsed) {
    return appendWorkflowMemory(project, "Positioning", output);
  }

  const title = readString(parsed, "workingTitle") || readString(parsed, "title");
  const audience = readString(parsed, "audience");
  const tone = readString(parsed, "tone");
  const summary = readString(parsed, "summary");
  const direction = readString(parsed, "direction");
  const genre = readGenre(parsed, "genre") ?? project.genre;

  return {
    ...project,
    title: title || project.title,
    subtitle: readString(parsed, "subtitle") || project.subtitle,
    genre,
    targetReader: audience || project.targetReader,
    writingGoal: direction || project.writingGoal,
    storyBible: {
      ...project.storyBible,
      premise: summary || project.storyBible.premise,
      narrativeRules:
        direction || tone
          ? [project.storyBible.narrativeRules, direction, tone]
              .filter(Boolean)
              .join("\n")
          : project.storyBible.narrativeRules,
    },
    styleGuide: {
      ...project.styleGuide,
      tone: tone || project.styleGuide.tone,
      updatedAt: new Date().toISOString(),
    },
    generationSettings: {
      ...project.generationSettings,
      genre,
      tone: tone || project.generationSettings.tone,
    },
  };
}

function applyStructureResult(
  project: BookProject,
  parsed: Record<string, unknown> | null,
  output: string,
  lang: "zh" | "en"
): BookProject {
  if (!parsed) {
    return appendWorkflowMemory(project, "Structure", output);
  }

  const now = new Date().toISOString();
  const chapterSpecs = readArray(parsed, "chapters")
    .map(readChapterSpec)
    .filter((item): item is { title: string; summary: string } =>
      Boolean(item)
    );
  const fallbackChapterCount = readNumber(parsed, "chapterCount") ?? 4;
  const specs =
    chapterSpecs.length > 0
      ? chapterSpecs
      : Array.from({ length: Math.max(1, fallbackChapterCount) }, (_, index) => ({
          title: lang === "zh" ? `第 ${index + 1} 章` : `Chapter ${index + 1}`,
          summary: "",
        }));
  const existingChapters = [...project.chapters].sort(
    (left, right) => left.order - right.order
  );
  const structuredChapters: BookChapterDraft[] = specs.map((spec, index) => {
    const existing = existingChapters[index];
    return {
      id: existing?.id ?? uuid(),
      title: spec.title || existing?.title || `Chapter ${index + 1}`,
      order: index + 1,
      status: existing?.status ?? "outline",
      stage: existing?.content.trim() ? existing.stage : "chapter-outline",
      summary: spec.summary || existing?.summary || "",
      content: existing?.content ?? "",
      notes: existing?.notes,
      reviewReportIds: existing?.reviewReportIds,
      updatedAt: now,
    };
  });
  const structuredChapterIds = new Set(
    structuredChapters.map((chapter) => chapter.id)
  );
  const retainedChapters = existingChapters.filter(
    (chapter) => !structuredChapterIds.has(chapter.id)
  );
  const chapters: BookChapterDraft[] = [
    ...structuredChapters,
    ...retainedChapters,
  ].map((chapter, index) => ({
    ...chapter,
    order: index + 1,
  }));
  const structure =
    readString(parsed, "structure") ||
    readString(parsed, "structureDirection") ||
    output;
  const pacing = readString(parsed, "pacing");

  return syncOutlineWithChapters({
    ...project,
    status: "planning",
    chapters,
    activeChapterId: project.activeChapterId ?? chapters[0]?.id,
    storyBible: {
      ...project.storyBible,
      structure,
    },
    generationSettings: {
      ...project.generationSettings,
      pacing: isPacing(pacing) ? pacing : project.generationSettings.pacing,
    },
  });
}

function applyAssetSuggestions(
  project: BookProject,
  parsed: Record<string, unknown> | null,
  output: string,
  lang: "zh" | "en",
  stepId: WorkspaceWorkflowStepId
): BookProject {
  if (!parsed) {
    return appendWorkflowSuggestion(project, stepId, "Asset suggestions", output);
  }

  const now = new Date().toISOString();
  const characters = readArray(parsed, "characters")
    .map((item) => readGeneratedCharacter(item, lang, now))
    .filter((item): item is WorkspaceCharacterProfile => Boolean(item));
  const lore = readArray(parsed, "lore")
    .map((item) => readGeneratedLore(item, lang, now))
    .filter((item): item is WorkspaceLoreEntry => Boolean(item));
  const references = readArray(parsed, "references")
    .map((item) => readGeneratedReference(item, lang, now))
    .filter((item): item is WorkspaceReferenceAsset => Boolean(item));
  const suggestions = readArray(parsed, "suggestions")
    .map((item) => readStringValue(item))
    .filter(Boolean)
    .join("\n");

  return appendWorkflowSuggestion(
    {
      ...project,
      characters: [...project.characters, ...characters],
      lore: [...project.lore, ...lore],
      references: [...project.references, ...references],
      storyGraph: appendAssetGraphNodes(project, characters, lore, now),
    },
    stepId,
    lang === "zh" ? "资产建议" : "Asset suggestions",
    suggestions || output
  );
}

function applyChapterWritingResult(
  project: BookProject,
  actionId: WorkspaceWorkflowActionId,
  activeChapterId: string | undefined,
  output: string
): BookProject {
  const activeChapter =
    project.chapters.find((chapter) => chapter.id === activeChapterId) ??
    project.chapters.find((chapter) => chapter.id === project.activeChapterId) ??
    project.chapters[0];
  if (!activeChapter) {
    return appendWorkflowMemory(project, "Drafting", output);
  }
  const now = new Date().toISOString();

  return syncOutlineWithChapters({
    ...project,
    status: "drafting",
    activeChapterId: activeChapter.id,
    chapters: project.chapters.map((chapter) => {
      if (chapter.id !== activeChapter.id) {
        return chapter;
      }
      const nextContent =
        actionId === "continue-writing" && chapter.content.trim()
          ? `${chapter.content.trim()}\n\n${output}`
          : output;
      return {
        ...chapter,
        content: nextContent,
        status: actionId === "draft-chapter" ? "draft" : "revising",
        stage:
          actionId === "humanize-prose"
            ? "humanization-pass"
            : actionId === "rewrite-chapter"
            ? "rewrite-pass"
            : "draft-writing",
        updatedAt: now,
      };
    }),
  });
}

function applyReviewResult(
  project: BookProject,
  type: WorkspaceQualityPassType | undefined,
  parsed: Record<string, unknown> | null,
  output: string,
  lang: "zh" | "en"
): BookProject {
  if (!type) {
    return project;
  }
  const now = new Date().toISOString();
  const issues = parsed
    ? readArray(parsed, "issues")
        .map((item) => readGeneratedReviewIssue(item))
        .filter((item): item is WorkspaceReviewIssue => Boolean(item))
    : [];
  const fallbackReport = createWorkspaceQualityReport(project, type, lang);
  const report: WorkspaceReviewReport = {
    ...fallbackReport,
    id: uuid(),
    title: readString(parsed, "title") || fallbackReport.title,
    summary: readString(parsed, "summary") || output || fallbackReport.summary,
    issues: issues.length > 0 ? issues : fallbackReport.issues,
    status:
      issues.length > 0 || fallbackReport.issues.length > 0 ? "open" : "resolved",
    createdAt: now,
    updatedAt: now,
  };

  return {
    ...project,
    status: "reviewing",
    reviewReports: [report, ...project.reviewReports].slice(0, 20),
  };
}

function applyPublishingPackage(
  project: BookProject,
  parsed: Record<string, unknown> | null,
  output: string
): BookProject {
  if (!parsed) {
    return appendWorkflowMemory(project, "Publishing package", output);
  }

  return {
    ...project,
    status: "publishing",
    subtitle: readString(parsed, "subtitle") || project.subtitle,
    publishingMetadata: {
      ...project.publishingMetadata,
      subtitleSuggestion:
        readString(parsed, "subtitle") ||
        project.publishingMetadata.subtitleSuggestion,
      description:
        readString(parsed, "description") ||
        project.publishingMetadata.description,
      introduction:
        readString(parsed, "introduction") ||
        project.publishingMetadata.introduction,
      authorNote:
        readString(parsed, "authorNote") ||
        project.publishingMetadata.authorNote,
      metadataNotes:
        readString(parsed, "metadata") ||
        readString(parsed, "metadataNotes") ||
        project.publishingMetadata.metadataNotes,
      backCoverText:
        readString(parsed, "backCoverCopy") ||
        readString(parsed, "backCoverText") ||
        project.publishingMetadata.backCoverText,
      acknowledgements: project.publishingMetadata.acknowledgements,
      exportFormat: project.publishingMetadata.exportFormat,
      updatedAt: new Date().toISOString(),
    },
  };
}

function mergeChapterWritingResult(
  latestProject: BookProject,
  result: WorkspaceAutomationResult
): BookProject {
  const resultChapter = result.project.chapters.find(
    (chapter) => chapter.id === result.affectedChapterId
  );
  if (!resultChapter) {
    return latestProject;
  }
  const latestChapter = latestProject.chapters.find(
    (chapter) => chapter.id === result.affectedChapterId
  );
  const baseChapterUpdatedAt =
    result.baseChapterUpdatedAt ?? result.baseProject.updatedAt;

  if (latestChapter?.updatedAt && latestChapter.updatedAt > baseChapterUpdatedAt) {
    return touchBookProject(
      appendWorkflowMemory(
        latestProject,
        getActionLabel(result.actionId, "en"),
        [
          "AI output was not applied because the chapter changed while the workflow action was running.",
          result.rawOutput,
        ].join("\n\n")
      )
    );
  }

  return touchBookProject(
    syncOutlineWithChapters({
      ...latestProject,
      status: result.project.status,
      activeChapterId: latestProject.activeChapterId ?? result.affectedChapterId,
      chapters: latestProject.chapters.map((chapter) =>
        chapter.id === result.affectedChapterId
          ? {
              ...chapter,
              content: resultChapter.content,
              status: resultChapter.status,
              stage: resultChapter.stage,
              updatedAt: resultChapter.updatedAt,
            }
          : chapter
      ),
      workflowState: mergeWorkflowState(latestProject, result),
    })
  );
}

function mergeStructureChapters(
  latestProject: BookProject,
  baseProject: BookProject,
  generatedProject: BookProject
): BookChapterDraft[] {
  const latestById = new Map(latestProject.chapters.map((chapter) => [chapter.id, chapter]));
  const baseById = new Map(baseProject.chapters.map((chapter) => [chapter.id, chapter]));
  const generatedIds = new Set(generatedProject.chapters.map((chapter) => chapter.id));
  const merged = generatedProject.chapters.map((generatedChapter) => {
    const latestChapter = latestById.get(generatedChapter.id);
    const baseChapter = baseById.get(generatedChapter.id);
    if (!latestChapter) {
      return generatedChapter;
    }

    return {
      ...latestChapter,
      title: keepConcurrentStringEdit(
        latestChapter.title,
        baseChapter?.title ?? latestChapter.title,
        generatedChapter.title
      ),
      summary: keepConcurrentStringEdit(
        latestChapter.summary,
        baseChapter?.summary ?? latestChapter.summary,
        generatedChapter.summary
      ),
      status: latestChapter.status,
      stage: latestChapter.content.trim() ? latestChapter.stage : generatedChapter.stage,
      order: generatedChapter.order,
      content: latestChapter.content,
      updatedAt:
        latestChapter.title === generatedChapter.title &&
        latestChapter.summary === generatedChapter.summary
          ? latestChapter.updatedAt
          : generatedChapter.updatedAt,
    };
  });
  const retainedChapters = latestProject.chapters
    .filter((chapter) => !generatedIds.has(chapter.id))
    .sort((left, right) => left.order - right.order);

  return [...merged, ...retainedChapters].map((chapter, index) => ({
    ...chapter,
    order: index + 1,
  }));
}

function mergeAssetResult(
  latestProject: BookProject,
  result: WorkspaceAutomationResult
): BookProject {
  const baseCharacterIds = new Set(
    result.baseProject.characters.map((character) => character.id)
  );
  const baseLoreIds = new Set(result.baseProject.lore.map((entry) => entry.id));
  const baseReferenceIds = new Set(
    result.baseProject.references.map((reference) => reference.id)
  );
  const generatedCharacters = result.project.characters.filter(
    (character) => !baseCharacterIds.has(character.id)
  );
  const generatedLore = result.project.lore.filter(
    (entry) => !baseLoreIds.has(entry.id)
  );
  const generatedReferences = result.project.references.filter(
    (reference) => !baseReferenceIds.has(reference.id)
  );
  const now = new Date().toISOString();

  return touchBookProject({
    ...latestProject,
    characters: [...latestProject.characters, ...generatedCharacters],
    lore: [...latestProject.lore, ...generatedLore],
    references: [...latestProject.references, ...generatedReferences],
    storyGraph: appendAssetGraphNodes(
      latestProject,
      generatedCharacters,
      generatedLore,
      now
    ),
    workflowState: mergeWorkflowState(latestProject, result),
  });
}

function appendAssetGraphNodes(
  project: BookProject,
  characters: WorkspaceCharacterProfile[],
  lore: WorkspaceLoreEntry[],
  now: string
): BookProject["storyGraph"] {
  const existingNodeIds = new Set(project.storyGraph.nodes.map((node) => node.id));
  const generatedNodes = [
    ...characters.map(
      (character): WorkspaceStoryGraphNode => ({
        id: `character-${character.id}`,
        type: "character",
        label: character.name || character.role,
        notes: [character.role, character.arc].filter(Boolean).join(" - "),
      })
    ),
    ...lore
      .map(loreToStoryGraphNode)
      .filter((node): node is WorkspaceStoryGraphNode => Boolean(node)),
  ].filter((node) => !existingNodeIds.has(node.id));

  return {
    ...project.storyGraph,
    nodes: [...project.storyGraph.nodes, ...generatedNodes],
    updatedAt: generatedNodes.length > 0 ? now : project.storyGraph.updatedAt,
  };
}

function loreToStoryGraphNode(
  entry: WorkspaceLoreEntry
): WorkspaceStoryGraphNode | null {
  if (!["location", "faction", "theme"].includes(entry.type)) {
    return null;
  }

  return {
    id: `lore-${entry.id}`,
    type:
      entry.type === "location"
        ? "location"
        : entry.type === "faction"
        ? "organization"
        : "theme",
    label: entry.title,
    notes: entry.body,
  };
}

function mergeWorkflowState(
  latestProject: BookProject,
  result: WorkspaceAutomationResult
): BookProject["workflowState"] {
  const suggestionById = new Map(
    [
      ...result.project.workflowState.suggestions,
      ...latestProject.workflowState.suggestions,
    ].map((suggestion) => [suggestion.id, suggestion])
  );

  return {
    ...result.project.workflowState,
    suggestions: Array.from(suggestionById.values()).slice(0, 12),
  };
}

function keepConcurrentStringEdit(
  latestValue: string,
  baseValue: string,
  generatedValue: string
) {
  return latestValue === baseValue ? generatedValue : latestValue;
}

function keepConcurrentOptionalStringEdit(
  latestValue: string | undefined,
  baseValue: string | undefined,
  generatedValue: string | undefined
) {
  return latestValue === baseValue ? generatedValue : latestValue;
}

function keepConcurrentValueEdit<T>(latestValue: T, baseValue: T, generatedValue: T) {
  return latestValue === baseValue ? generatedValue : latestValue;
}

function isChapterWritingAction(actionId: WorkspaceWorkflowActionId) {
  return (
    actionId === "draft-chapter" ||
    actionId === "continue-writing" ||
    actionId === "rewrite-chapter" ||
    actionId === "humanize-prose"
  );
}

function isStructureAction(actionId: WorkspaceWorkflowActionId) {
  return (
    actionId === "generate-structure" ||
    actionId === "rebalance-pacing" ||
    actionId === "generate-outline"
  );
}

function getActiveAutomationChapter(
  project: BookProject,
  activeChapterId: string | undefined
) {
  return (
    project.chapters.find((chapter) => chapter.id === activeChapterId) ??
    project.chapters.find((chapter) => chapter.id === project.activeChapterId) ??
    project.chapters[0]
  );
}

function advanceWorkflow(
  project: BookProject,
  stepId: WorkspaceWorkflowStepId,
  actionId: WorkspaceWorkflowActionId,
  lang: "zh" | "en"
): BookProject {
  const nextStepId = NEXT_STEP_MAP[stepId] ?? stepId;
  const completedState = markWorkflowStepComplete(
    normalizeWorkspaceWorkflowState(project.workflowState, project),
    stepId
  );
  const lastRun: WorkspaceWorkflowRunResult = {
    id: uuid(),
    actionId,
    title: getActionLabel(actionId, lang),
    summary:
      lang === "zh"
        ? "AI 已将结果合并到当前图书项目。"
        : "AI merged the result into the current book project.",
    createdAt: new Date().toISOString(),
  };

  return {
    ...project,
    workflowState: {
      ...completedState,
      currentStepId: nextStepId,
      currentPhase: getWorkflowStepPhase(nextStepId),
      lastRun,
      updatedAt: new Date().toISOString(),
    },
  };
}

function appendWorkflowMemory(
  project: BookProject,
  label: string,
  output: string
): BookProject {
  const now = new Date().toISOString();
  return {
    ...project,
    writerMemory: {
      ...project.writerMemory,
      continuityNotes: [
        project.writerMemory.continuityNotes,
        `[${label} - ${now}]\n${output}`,
      ]
        .filter(Boolean)
        .join("\n\n"),
      updatedAt: now,
    },
  };
}

function appendWorkflowSuggestion(
  project: BookProject,
  stepId: WorkspaceWorkflowStepId,
  title: string,
  body: string
): BookProject {
  return {
    ...project,
    workflowState: {
      ...project.workflowState,
      suggestions: [
        {
          id: uuid(),
          stepId,
          title,
          body,
          actionId: "suggest-assets" as const,
          createdAt: new Date().toISOString(),
        },
        ...project.workflowState.suggestions,
      ].slice(0, 12),
      updatedAt: new Date().toISOString(),
    },
  };
}

function buildAutomationSystemPrompt(actionId: WorkspaceWorkflowActionId) {
  if (
    actionId === "draft-chapter" ||
    actionId === "continue-writing" ||
    actionId === "rewrite-chapter" ||
    actionId === "humanize-prose"
  ) {
    return "You are Goose Book's writing collaborator. Return only manuscript prose. Preserve author intent and avoid generic AI texture.";
  }

  return "You are Goose Book's workflow orchestrator. Return strict JSON only. No markdown fences, no commentary.";
}

function buildAutomationPrompt(
  project: BookProject,
  actionId: WorkspaceWorkflowActionId,
  activeChapterId: string | undefined,
  lang: "zh" | "en"
) {
  const activeChapter =
    project.chapters.find((chapter) => chapter.id === activeChapterId) ??
    project.chapters.find((chapter) => chapter.id === project.activeChapterId) ??
    project.chapters[0];
  const chapters = [...project.chapters]
    .sort((left, right) => left.order - right.order)
    .map((chapter) =>
      [
        `${chapter.order}. ${chapter.title}`,
        `status=${chapter.status}`,
        `summary=${chapter.summary || "empty"}`,
        `excerpt=${chapter.content.slice(0, 900) || "empty"}`,
      ].join("\n")
    )
    .join("\n\n");
  const context = [
    `Action: ${actionId}`,
    `UI language: ${lang}`,
    `Book title: ${project.title}`,
    `Topic or idea: ${project.topic || project.title}`,
    `Genre: ${project.genre}`,
    `Target reader: ${project.targetReader || "unknown"}`,
    `Writing goal: ${project.writingGoal || "unknown"}`,
    `Tone: ${project.generationSettings.tone}`,
    `Pacing: ${project.generationSettings.pacing}`,
    `Story Bible premise: ${project.storyBible.premise || "empty"}`,
    `Story Bible structure: ${project.storyBible.structure || "empty"}`,
    `World notes: ${project.storyBible.worldNotes || "empty"}`,
    `Style guide tone: ${project.styleGuide.tone || "empty"}`,
    `Style guide avoid: ${project.styleGuide.avoid || "empty"}`,
    `Writer memory: ${project.writerMemory.continuityNotes || "empty"}`,
    `References: ${
      project.references
        .map((reference) =>
          [reference.kind, reference.title, reference.sourceUrl, reference.body]
            .filter(Boolean)
            .join(" | ")
        )
        .join("\n") || "none"
    }`,
    `Chapters:\n${chapters || "none"}`,
    activeChapter
      ? `Active chapter:\n${activeChapter.title}\n${activeChapter.summary}\n${activeChapter.content}`
      : "Active chapter: none",
  ].join("\n");

  return [context, "", getActionInstruction(actionId, lang)].join("\n");
}

function getActionInstruction(
  actionId: WorkspaceWorkflowActionId,
  lang: "zh" | "en"
) {
  if (actionId === "infer-positioning" || actionId === "refine-idea") {
    return [
      "Return JSON:",
      "{",
      '  "workingTitle": string,',
      '  "subtitle": string,',
      '  "genre": "novel" | "memoir" | "essay" | "biography" | "travel-journal" | "philosophy-notebook" | "children-story" | "literary-fiction",',
      '  "audience": string,',
      '  "tone": string,',
      '  "summary": string,',
      '  "direction": string',
      "}",
    ].join("\n");
  }
  if (
    actionId === "generate-structure" ||
    actionId === "rebalance-pacing" ||
    actionId === "generate-outline"
  ) {
    return [
      "Return JSON:",
      "{",
      '  "chapterCount": number,',
      '  "pacing": "quiet" | "balanced" | "page-turner" | "lyrical",',
      '  "structure": string,',
      '  "chapters": [{ "title": string, "summary": string }]',
      "}",
      "Keep existing chapter content safe; structure should be editable and concise.",
    ].join("\n");
  }
  if (actionId === "suggest-assets") {
    return [
      "Return JSON:",
      "{",
      '  "characters": [{ "name": string, "role": string, "motivation": string, "flaw": string, "arc": string }],',
      '  "lore": [{ "type": "world-rule" | "timeline" | "location" | "faction" | "theme" | "constraint", "title": string, "body": string }],',
      '  "references": [{ "title": string, "body": string, "sourceUrl": string }],',
      '  "suggestions": string[]',
      "}",
      "Only include assets that are clearly useful for this book.",
    ].join("\n");
  }
  if (REVIEW_ACTIONS[actionId]) {
    return [
      "Return JSON:",
      "{",
      '  "title": string,',
      '  "summary": string,',
      '  "issues": [{ "severity": "low" | "medium" | "high", "chapterTitle": string, "issue": string, "suggestion": string }]',
      "}",
      "Make issues actionable. Do not rewrite prose.",
    ].join("\n");
  }
  if (actionId === "generate-publishing-package") {
    return [
      "Return JSON:",
      "{",
      '  "subtitle": string,',
      '  "description": string,',
      '  "introduction": string,',
      '  "authorNote": string,',
      '  "metadata": string,',
      '  "backCoverCopy": string',
      "}",
    ].join("\n");
  }

  return lang === "zh"
    ? "返回当前章节正文，不要解释。"
    : "Return only the active chapter prose, no explanation.";
}

function parseJsonObject(value: string): Record<string, unknown> | null {
  const trimmed = value.trim();
  const json = trimmed.match(/\{[\s\S]*\}/)?.[0] ?? trimmed;
  try {
    const parsed: unknown = JSON.parse(json);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function readGeneratedCharacter(
  item: unknown,
  lang: "zh" | "en",
  now: string
): WorkspaceCharacterProfile | null {
  if (!isRecord(item)) {
    return null;
  }
  const name = readString(item, "name");
  if (!name) {
    return null;
  }

  return {
    id: uuid(),
    name,
    role: readString(item, "role") || (lang === "zh" ? "角色" : "Character"),
    appearance: "",
    occupation: "",
    fears: "",
    desires: "",
    motivations: readString(item, "motivation"),
    flaws: readString(item, "flaw"),
    speechStyle: readString(item, "speechStyle"),
    relationships: "",
    arc: readString(item, "arc"),
    secrets: "",
    development: "",
    updatedAt: now,
  };
}

function readGeneratedLore(
  item: unknown,
  lang: "zh" | "en",
  now: string
): WorkspaceLoreEntry | null {
  if (!isRecord(item)) {
    return null;
  }
  const title = readString(item, "title");
  if (!title) {
    return null;
  }
  const type = readString(item, "type");

  return {
    id: uuid(),
    type: isLoreType(type) ? type : "constraint",
    title,
    body: readString(item, "body") || (lang === "zh" ? "待补充" : "To refine"),
    updatedAt: now,
  };
}

function readGeneratedReference(
  item: unknown,
  lang: "zh" | "en",
  now: string
): WorkspaceReferenceAsset | null {
  if (!isRecord(item)) {
    return null;
  }
  const title = readString(item, "title");
  if (!title) {
    return null;
  }

  return {
    id: uuid(),
    kind: "note",
    title,
    body: readString(item, "body") || (lang === "zh" ? "待整理" : "To organize"),
    sourceUrl: readString(item, "sourceUrl") || undefined,
    updatedAt: now,
  };
}

function readGeneratedReviewIssue(item: unknown): WorkspaceReviewIssue | null {
  if (!isRecord(item)) {
    return null;
  }
  const issue = readString(item, "issue");
  const suggestion = readString(item, "suggestion");
  if (!issue || !suggestion) {
    return null;
  }
  const severity = readString(item, "severity");

  return {
    id: uuid(),
    severity: isSeverity(severity) ? severity : "medium",
    chapterId: undefined,
    issue,
    suggestion,
    status: "open",
  };
}

function readChapterSpec(item: unknown) {
  if (!isRecord(item)) {
    return null;
  }
  const title = readString(item, "title");
  if (!title) {
    return null;
  }
  return {
    title,
    summary: readString(item, "summary"),
  };
}

function getActionLabel(actionId: WorkspaceWorkflowActionId, lang: "zh" | "en") {
  const labels: Record<WorkspaceWorkflowActionId, { zh: string; en: string }> = {
    "infer-positioning": { zh: "自动定位", en: "Infer Positioning" },
    "refine-idea": { zh: "细化想法", en: "Refine Idea" },
    "generate-structure": { zh: "生成结构", en: "Generate Structure" },
    "rebalance-pacing": { zh: "重平衡节奏", en: "Rebalance Pacing" },
    "generate-outline": { zh: "生成大纲", en: "Generate Outline" },
    "suggest-assets": { zh: "建议资产", en: "Suggest Assets" },
    "draft-chapter": { zh: "生成本章", en: "Draft Chapter" },
    "continue-writing": { zh: "继续写作", en: "Continue Writing" },
    "rewrite-chapter": { zh: "重写本章", en: "Rewrite Chapter" },
    "humanize-prose": { zh: "人味润色", en: "Humanize Writing" },
    "run-structural-review": { zh: "结构检查", en: "Structure Review" },
    "run-style-review": { zh: "风格检查", en: "Style Review" },
    "run-fact-review": { zh: "事实检查", en: "Fact Review" },
    "run-proofreading": { zh: "校对", en: "Proofreading" },
    "generate-publishing-package": { zh: "生成出版包", en: "Generate Package" },
    "export-book": { zh: "导出图书", en: "Export Book" },
    "publish-goosehub": { zh: "发布版本", en: "Publish Edition" },
  };

  return labels[actionId][lang];
}

function appendWorkflowSuggestionSafe(value: string) {
  return value.trim().slice(0, 1200);
}

function readString(record: Record<string, unknown> | null, key: string): string {
  if (!record) {
    return "";
  }
  const value = record[key];
  return typeof value === "string" ? value.trim() : "";
}

function readStringValue(value: unknown): string {
  return typeof value === "string" ? appendWorkflowSuggestionSafe(value) : "";
}

function readNumber(record: Record<string, unknown>, key: string): number | null {
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readArray(record: Record<string, unknown>, key: string): unknown[] {
  const value = record[key];
  return Array.isArray(value) ? value : [];
}

function readGenre(
  record: Record<string, unknown>,
  key: string
): WritingGenre | null {
  const value = readString(record, key);
  return isWritingGenre(value) ? value : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function isWritingGenre(value: string): value is WritingGenre {
  return [
    "novel",
    "memoir",
    "essay",
    "biography",
    "travel-journal",
    "philosophy-notebook",
    "children-story",
    "literary-fiction",
  ].includes(value);
}

function isPacing(
  value: string
): value is BookProject["generationSettings"]["pacing"] {
  return ["quiet", "balanced", "page-turner", "lyrical"].includes(value);
}

function isLoreType(value: string): value is WorkspaceLoreEntry["type"] {
  return [
    "world-rule",
    "timeline",
    "location",
    "faction",
    "theme",
    "constraint",
  ].includes(value);
}

function isSeverity(value: string): value is WorkspaceReviewIssue["severity"] {
  return ["low", "medium", "high"].includes(value);
}
