import type {
  BookChapterDraft,
  BookProject,
  WorkspaceWorkflowActionId,
  WorkspaceWorkflowPhase,
  WorkspaceWorkflowState,
  WorkspaceWorkflowStepId,
  WritingGenre,
} from "@/types";

export interface WorkspaceWorkflowStep {
  id: WorkspaceWorkflowStepId;
  phase: WorkspaceWorkflowPhase;
  label: { zh: string; en: string };
  description: { zh: string; en: string };
  required: "yes" | "optional" | "conditional";
  visible: boolean;
  actions: WorkspaceWorkflowActionId[];
}

export interface WorkspaceWorkflowAction {
  id: WorkspaceWorkflowActionId;
  label: { zh: string; en: string };
  description: { zh: string; en: string };
  stepId: WorkspaceWorkflowStepId;
  primary?: boolean;
}

const RESEARCH_GENRES = new Set<WritingGenre>([
  "memoir",
  "essay",
  "biography",
  "travel-journal",
  "philosophy-notebook",
]);

const ASSET_GENRES = new Set<WritingGenre>([
  "novel",
  "memoir",
  "biography",
  "travel-journal",
  "children-story",
  "literary-fiction",
]);

const FACT_REVIEW_GENRES = new Set<WritingGenre>([
  "memoir",
  "essay",
  "biography",
  "travel-journal",
  "philosophy-notebook",
]);

const WORKFLOW_STEPS: Array<Omit<WorkspaceWorkflowStep, "visible">> = [
  {
    id: "idea-positioning",
    phase: "plan",
    label: { zh: "想法与定位", en: "Idea & Positioning" },
    description: {
      zh: "从最少输入推断标题、读者、语气、摘要和写作方向。",
      en: "Infer title, audience, tone, summary, and direction from minimal input.",
    },
    required: "yes",
    actions: ["infer-positioning", "refine-idea"],
  },
  {
    id: "research",
    phase: "plan",
    label: { zh: "研究", en: "Research" },
    description: {
      zh: "整理参考素材、概念、术语和非虚构写作依据。",
      en: "Organize references, concepts, terminology, and non-fiction support.",
    },
    required: "optional",
    actions: ["suggest-assets"],
  },
  {
    id: "structure-planning",
    phase: "plan",
    label: { zh: "结构规划", en: "Structure Planning" },
    description: {
      zh: "自动生成章节数、节奏、结构和推进方式。",
      en: "Generate chapter count, pacing, structure, and progression.",
    },
    required: "yes",
    actions: ["generate-structure", "rebalance-pacing"],
  },
  {
    id: "outline",
    phase: "plan",
    label: { zh: "大纲", en: "Outline" },
    description: {
      zh: "生成章节目标、进度和叙事平衡。",
      en: "Generate chapter goals, progress, and narrative balance.",
    },
    required: "yes",
    actions: ["generate-outline"],
  },
  {
    id: "assets",
    phase: "write",
    label: { zh: "资产", en: "Assets" },
    description: {
      zh: "按文体建议角色、时间线、术语、参考素材或设定资产。",
      en: "Suggest characters, timelines, terms, references, or lore by genre.",
    },
    required: "conditional",
    actions: ["suggest-assets"],
  },
  {
    id: "drafting",
    phase: "write",
    label: { zh: "起草", en: "Drafting" },
    description: {
      zh: "以当前章节、Story Bible、作者记忆和风格指南生成或续写正文。",
      en: "Draft or continue prose from chapter context, Story Bible, memory, and style.",
    },
    required: "yes",
    actions: ["draft-chapter", "continue-writing", "rewrite-chapter"],
  },
  {
    id: "chapter-workflow",
    phase: "write",
    label: { zh: "章节流程", en: "Chapter Workflow" },
    description: {
      zh: "查看章节状态、健康度、未解决问题和下一步建议。",
      en: "Track chapter status, health, unresolved issues, and next suggestions.",
    },
    required: "yes",
    actions: ["humanize-prose", "run-style-review"],
  },
  {
    id: "structural-review",
    phase: "review",
    label: { zh: "结构检查", en: "Structural Review" },
    description: {
      zh: "检查节奏、重复、弱段落、转场缺口和章节平衡。",
      en: "Check pacing, repetition, weak sections, transition gaps, and balance.",
    },
    required: "yes",
    actions: ["run-structural-review"],
  },
  {
    id: "style-review",
    phase: "review",
    label: { zh: "风格检查", en: "Style Review" },
    description: {
      zh: "减少 AI 味、重复结构、泛化措辞和语气不一致。",
      en: "Reduce AI texture, repeated structure, generic wording, and tone drift.",
    },
    required: "yes",
    actions: ["run-style-review", "humanize-prose"],
  },
  {
    id: "fact-review",
    phase: "review",
    label: { zh: "事实检查", en: "Fact Review" },
    description: {
      zh: "检查未支撑断言、术语不一致和时间线冲突。",
      en: "Check unsupported claims, terminology drift, and timeline conflicts.",
    },
    required: "conditional",
    actions: ["run-fact-review"],
  },
  {
    id: "proofreading",
    phase: "review",
    label: { zh: "校对", en: "Proofreading" },
    description: {
      zh: "检查语法、标点、格式和一致性。",
      en: "Check grammar, punctuation, formatting, and consistency.",
    },
    required: "yes",
    actions: ["run-proofreading"],
  },
  {
    id: "publishing-package",
    phase: "publish",
    label: { zh: "出版包", en: "Publishing Package" },
    description: {
      zh: "生成副标题、图书描述、引言、作者说明、元数据和封底文案。",
      en: "Generate subtitle, description, introduction, author note, metadata, and back cover copy.",
    },
    required: "yes",
    actions: ["generate-publishing-package"],
  },
  {
    id: "export",
    phase: "publish",
    label: { zh: "导出", en: "Export" },
    description: {
      zh: "导出 Markdown、EPUB 或 PDF。",
      en: "Export Markdown, EPUB, or PDF.",
    },
    required: "yes",
    actions: ["export-book"],
  },
  {
    id: "goosehub-publish",
    phase: "publish",
    label: { zh: "发布到 GooseHub", en: "GooseHub Publish" },
    description: {
      zh: "从 Workspace 进入公开、私密或仅链接可见发布流程。",
      en: "Publish public, private, or link-only editions from Workspace.",
    },
    required: "optional",
    actions: ["publish-goosehub"],
  },
];

const ACTION_LABELS: Record<
  WorkspaceWorkflowActionId,
  { label: { zh: string; en: string }; description: { zh: string; en: string } }
> = {
  "infer-positioning": {
    label: { zh: "自动定位", en: "Infer Positioning" },
    description: {
      zh: "让 AI 从当前想法推断标题、读者、语气和方向。",
      en: "Let AI infer title, audience, tone, and direction from the idea.",
    },
  },
  "refine-idea": {
    label: { zh: "细化想法", en: "Refine Idea" },
    description: {
      zh: "保留当前方向，但让 AI 提出更清晰的定位版本。",
      en: "Keep the direction and ask AI for clearer variants.",
    },
  },
  "generate-structure": {
    label: { zh: "生成结构", en: "Generate Structure" },
    description: {
      zh: "生成章节结构、节奏和推进方式。",
      en: "Generate chapter structure, pacing, and progression.",
    },
  },
  "rebalance-pacing": {
    label: { zh: "重平衡节奏", en: "Rebalance Pacing" },
    description: {
      zh: "检查并调整章节节奏和篇幅分布。",
      en: "Review and adjust chapter rhythm and length balance.",
    },
  },
  "generate-outline": {
    label: { zh: "生成大纲", en: "Generate Outline" },
    description: {
      zh: "为每章生成可编辑目标。",
      en: "Generate editable goals for each chapter.",
    },
  },
  "suggest-assets": {
    label: { zh: "建议资产", en: "Suggest Assets" },
    description: {
      zh: "按文体提出角色、设定、时间线、术语或参考素材建议。",
      en: "Suggest characters, lore, timelines, terms, or references by genre.",
    },
  },
  "draft-chapter": {
    label: { zh: "生成本章", en: "Draft Chapter" },
    description: {
      zh: "根据当前章节目标生成正文。",
      en: "Draft prose from the active chapter goal.",
    },
  },
  "continue-writing": {
    label: { zh: "继续写作", en: "Continue Writing" },
    description: {
      zh: "顺着当前正文继续写。",
      en: "Continue from the current prose.",
    },
  },
  "rewrite-chapter": {
    label: { zh: "重写本章", en: "Rewrite Chapter" },
    description: {
      zh: "重写当前章节以改善清晰度和节奏。",
      en: "Rewrite the active chapter for clarity and rhythm.",
    },
  },
  "humanize-prose": {
    label: { zh: "人味润色", en: "Humanize Writing" },
    description: {
      zh: "减少模板感并强化作者声音。",
      en: "Reduce template texture and strengthen authorial voice.",
    },
  },
  "run-structural-review": {
    label: { zh: "运行结构检查", en: "Run Structure Review" },
    description: {
      zh: "生成结构问题和修复建议。",
      en: "Generate structural issues and fixes.",
    },
  },
  "run-style-review": {
    label: { zh: "运行风格检查", en: "Run Style Review" },
    description: {
      zh: "检查 AI 味、重复和语气漂移。",
      en: "Check AI texture, repetition, and tone drift.",
    },
  },
  "run-fact-review": {
    label: { zh: "运行事实检查", en: "Run Fact Review" },
    description: {
      zh: "检查事实支撑、术语和时间线。",
      en: "Check factual support, terminology, and timeline.",
    },
  },
  "run-proofreading": {
    label: { zh: "运行校对", en: "Run Proofreading" },
    description: {
      zh: "检查语法、标点、格式和一致性。",
      en: "Check grammar, punctuation, formatting, and consistency.",
    },
  },
  "generate-publishing-package": {
    label: { zh: "生成出版包", en: "Generate Package" },
    description: {
      zh: "生成图书描述、引言、作者说明和封底文案。",
      en: "Generate description, introduction, author note, and back cover copy.",
    },
  },
  "export-book": {
    label: { zh: "导出图书", en: "Export Book" },
    description: {
      zh: "使用当前导出格式保存图书。",
      en: "Save the book in the selected export format.",
    },
  },
  "publish-goosehub": {
    label: { zh: "发布版本", en: "Publish Edition" },
    description: {
      zh: "打开 Workspace 发布流程。",
      en: "Open the Workspace publishing flow.",
    },
  },
};

export function normalizeWorkspaceWorkflowState(
  state?: Partial<WorkspaceWorkflowState>,
  project?: Pick<BookProject, "status" | "chapters" | "activeChapterId">
): WorkspaceWorkflowState {
  const currentStepId =
    state?.currentStepId && isWorkflowStepId(state.currentStepId)
      ? state.currentStepId
      : inferCurrentWorkflowStep(project);
  const currentPhase =
    state?.currentPhase && isWorkflowPhase(state.currentPhase)
      ? state.currentPhase
      : getWorkflowStepPhase(currentStepId);

  return {
    currentPhase,
    currentStepId,
    completedStepIds: sanitizeStepIds(state?.completedStepIds),
    dismissedStepIds: sanitizeStepIds(state?.dismissedStepIds),
    suggestions: state?.suggestions ?? [],
    lastRun: state?.lastRun,
    updatedAt: state?.updatedAt ?? new Date().toISOString(),
  };
}

export function getWorkflowStepsForProject(
  project: Pick<
    BookProject,
    "genre" | "references" | "characters" | "lore" | "chapters" | "workflowState"
  >
): WorkspaceWorkflowStep[] {
  const showResearch =
    RESEARCH_GENRES.has(project.genre) || project.references.length > 0;
  const showAssets =
    ASSET_GENRES.has(project.genre) ||
    project.characters.length > 0 ||
    project.lore.length > 0;
  const showFactReview =
    FACT_REVIEW_GENRES.has(project.genre) || project.references.length > 0;

  return WORKFLOW_STEPS.map((step) => ({
    ...step,
    visible:
      step.id === "research"
        ? showResearch
        : step.id === "assets"
        ? showAssets
        : step.id === "fact-review"
        ? showFactReview
        : !project.workflowState.dismissedStepIds.includes(step.id),
  }));
}

export function getWorkflowAction(
  actionId: WorkspaceWorkflowActionId,
  stepId: WorkspaceWorkflowStepId
): WorkspaceWorkflowAction {
  const action = ACTION_LABELS[actionId];

  return {
    id: actionId,
    stepId,
    label: action.label,
    description: action.description,
  };
}

export function getRecommendedWorkflowActions(
  project: Pick<
    BookProject,
    | "workflowState"
    | "title"
    | "topic"
    | "targetReader"
    | "storyBible"
    | "chapters"
    | "reviewReports"
    | "publishingMetadata"
    | "genre"
    | "references"
    | "characters"
    | "lore"
  >,
  activeChapter?: BookChapterDraft | null
): WorkspaceWorkflowAction[] {
  const steps = getWorkflowStepsForProject(project);
  const currentStep =
    steps.find((step) => step.id === project.workflowState.currentStepId) ??
    steps.find((step) => step.visible) ??
    steps[0];
  if (!currentStep) {
    return [];
  }
  const actions = currentStep.actions.map((actionId, index) => ({
    ...getWorkflowAction(actionId, currentStep.id),
    primary: index === 0,
  }));

  if (!project.targetReader && currentStep.id !== "idea-positioning") {
    return [
      {
        ...getWorkflowAction("infer-positioning", "idea-positioning"),
        primary: true,
      },
      ...actions.slice(0, 2),
    ];
  }
  if (!project.storyBible.structure && currentStep.phase !== "publish") {
    return [
      {
        ...getWorkflowAction("generate-structure", "structure-planning"),
        primary: true,
      },
      ...actions.slice(0, 2),
    ];
  }
  if (activeChapter && !activeChapter.content.trim()) {
    return [
      {
        ...getWorkflowAction("draft-chapter", "drafting"),
        primary: true,
      },
      ...actions.filter((action) => action.id !== "draft-chapter").slice(0, 2),
    ];
  }
  if (
    project.chapters.some((chapter) => chapter.content.trim()) &&
    project.reviewReports.length === 0 &&
    currentStep.phase !== "plan"
  ) {
    return [
      {
        ...getWorkflowAction("run-structural-review", "structural-review"),
        primary: true,
      },
      ...actions.slice(0, 2),
    ];
  }
  if (!project.publishingMetadata.description && currentStep.phase === "publish") {
    return [
      {
        ...getWorkflowAction("generate-publishing-package", "publishing-package"),
        primary: true,
      },
      ...actions.slice(0, 2),
    ];
  }

  return actions;
}

export function markWorkflowStepComplete(
  state: WorkspaceWorkflowState,
  stepId: WorkspaceWorkflowStepId
): WorkspaceWorkflowState {
  return {
    ...state,
    completedStepIds: Array.from(new Set([...state.completedStepIds, stepId])),
    updatedAt: new Date().toISOString(),
  };
}

export function getWorkflowStepPhase(
  stepId: WorkspaceWorkflowStepId
): WorkspaceWorkflowPhase {
  return WORKFLOW_STEPS.find((step) => step.id === stepId)?.phase ?? "plan";
}

export function getWorkflowPhaseLabel(
  phase: WorkspaceWorkflowPhase,
  lang: "zh" | "en"
) {
  const labels: Record<WorkspaceWorkflowPhase, { zh: string; en: string }> = {
    plan: { zh: "规划", en: "Plan" },
    write: { zh: "写作", en: "Write" },
    review: { zh: "检查", en: "Review" },
    publish: { zh: "出版", en: "Publish" },
  };

  return labels[phase][lang];
}

function inferCurrentWorkflowStep(
  project?: Pick<BookProject, "status" | "chapters" | "activeChapterId">
): WorkspaceWorkflowStepId {
  if (!project) {
    return "idea-positioning";
  }
  if (project.status === "publishing" || project.status === "completed") {
    return "publishing-package";
  }
  if (project.status === "reviewing") {
    return "structural-review";
  }
  const activeChapter =
    project.chapters.find((chapter) => chapter.id === project.activeChapterId) ??
    project.chapters[0];
  if (activeChapter?.content.trim()) {
    return "chapter-workflow";
  }
  if (activeChapter?.summary.trim()) {
    return "drafting";
  }
  return "idea-positioning";
}

function sanitizeStepIds(
  stepIds?: WorkspaceWorkflowStepId[]
): WorkspaceWorkflowStepId[] {
  return Array.from(new Set((stepIds ?? []).filter(isWorkflowStepId)));
}

function isWorkflowStepId(value: string): value is WorkspaceWorkflowStepId {
  return WORKFLOW_STEPS.some((step) => step.id === value);
}

function isWorkflowPhase(value: string): value is WorkspaceWorkflowPhase {
  return ["plan", "write", "review", "publish"].includes(value);
}
