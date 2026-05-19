import { v4 as uuid } from "uuid";
import type {
  BookChapterDraft,
  BookProject,
  WorkspaceQualityPassType,
  NarrativeStyle,
  Story,
  StoryLayer,
  StoryBible,
  UserPreferences,
  WorkspaceCharacterProfile,
  WorkspacePublishingMetadata,
  WorkspaceReferenceAsset,
  WorkspaceReviewReport,
  WorkspaceStyleGuide,
  WorkspaceWorkflowState,
  WriterMemory,
  WritingGenre,
  WritingPipelineStage,
  WorkspaceLoreEntry,
  WorkspaceOutlineNode,
  WorkspaceSkillPreset,
  WorkspaceStoryGraph,
  WorkspaceVersionSnapshot,
  WorkspaceGenerationSettings,
} from "@/types";
import { normalizeWorkspaceWorkflowState } from "./workspaceWorkflow";

export const WRITING_GENRES: Array<{
  id: WritingGenre;
  label: { zh: string; en: string };
  rhythm: string;
  paragraphDensity: string;
  dialogueRatio: string;
  languageStyle: string;
}> = [
  {
    id: "novel",
    label: { zh: "小说", en: "Novel" },
    rhythm: "scene-first, character-led, with tension carried between chapters",
    paragraphDensity: "medium",
    dialogueRatio: "medium-high",
    languageStyle: "specific, sensory, and emotionally paced",
  },
  {
    id: "memoir",
    label: { zh: "回忆录", en: "Memoir" },
    rhythm: "reflective, intimate, memory-driven",
    paragraphDensity: "medium",
    dialogueRatio: "low-medium",
    languageStyle: "personal, restrained, and observant",
  },
  {
    id: "essay",
    label: { zh: "随笔", en: "Essay" },
    rhythm: "argument-led with graceful turns and examples",
    paragraphDensity: "medium-high",
    dialogueRatio: "low",
    languageStyle: "clear, literary, and exploratory",
  },
  {
    id: "biography",
    label: { zh: "传记", en: "Biography" },
    rhythm: "chronological with selective dramatic scenes",
    paragraphDensity: "medium-high",
    dialogueRatio: "low-medium",
    languageStyle: "grounded, vivid, and historically careful",
  },
  {
    id: "travel-journal",
    label: { zh: "旅行日记", en: "Travel Journal" },
    rhythm: "place-led, sensory, episodic",
    paragraphDensity: "medium",
    dialogueRatio: "medium",
    languageStyle: "observant, tactile, and warm",
  },
  {
    id: "philosophy-notebook",
    label: { zh: "哲学札记", en: "Philosophy Notebook" },
    rhythm: "fragmented, questioning, concept-driven",
    paragraphDensity: "low-medium",
    dialogueRatio: "low",
    languageStyle: "precise, quiet, and willing to leave ambiguity",
  },
  {
    id: "children-story",
    label: { zh: "儿童故事", en: "Children's Story" },
    rhythm: "simple scenes, repetition with variation, clear emotional beats",
    paragraphDensity: "low",
    dialogueRatio: "medium",
    languageStyle: "plain, playful, concrete, never condescending",
  },
  {
    id: "literary-fiction",
    label: { zh: "文学小说", en: "Literary Fiction" },
    rhythm: "atmospheric, subtext-heavy, patient",
    paragraphDensity: "medium",
    dialogueRatio: "variable",
    languageStyle: "textured, image-rich, and comfortable with silence",
  },
];

export const WRITING_PIPELINE_STAGES: Array<{
  id: WritingPipelineStage;
  label: { zh: string; en: string };
  output: string;
}> = [
  {
    id: "theme-understanding",
    label: { zh: "理解主题", en: "Theme Understanding" },
    output: "clarify the book's central question and emotional promise",
  },
  {
    id: "narrative-planning",
    label: { zh: "叙事规划", en: "Narrative Planning" },
    output: "choose point of view, pacing, scope, and narrative contract",
  },
  {
    id: "story-structure",
    label: { zh: "故事结构", en: "Story Structure" },
    output: "turn the premise into a durable chapter architecture",
  },
  {
    id: "character-building",
    label: { zh: "角色建立", en: "Character Building" },
    output: "define characters, tensions, relationships, and motives",
  },
  {
    id: "chapter-outline",
    label: { zh: "章节大纲", en: "Chapter Outline" },
    output: "produce editable chapter-level goals before drafting",
  },
  {
    id: "draft-writing",
    label: { zh: "初稿写作", en: "Draft Writing" },
    output: "write draft prose from the accepted outline and bible",
  },
  {
    id: "rewrite-pass",
    label: { zh: "重写润色", en: "Rewrite Pass" },
    output: "reshape rhythm, clarity, and scene continuity",
  },
  {
    id: "humanization-pass",
    label: { zh: "人味修正", en: "Humanization Pass" },
    output: "remove standard AI texture while preserving author voice",
  },
  {
    id: "continuity-pass",
    label: { zh: "连续性检查", en: "Continuity Pass" },
    output: "check names, timeline, memory, facts, and repeated claims",
  },
];

export const STORY_BIBLE_GENRES = new Set<WritingGenre>([
  "novel",
  "memoir",
  "biography",
  "travel-journal",
  "children-story",
  "literary-fiction",
]);

export const WORKSPACE_SKILL_PRESETS: WorkspaceSkillPreset[] = [
  {
    id: "draft-chapter",
    category: "writing",
    label: { zh: "生成本章", en: "Draft Chapter" },
    description: {
      zh: "根据章节目标、Story Bible 和作者记忆生成当前章节初稿。",
      en: "Draft the active chapter from its goal, Story Bible, and Writer Memory.",
    },
  },
  {
    id: "generate-outline",
    category: "structure",
    label: { zh: "生成大纲", en: "Generate Outline" },
    description: {
      zh: "把主题整理成章节结构和推进节奏。",
      en: "Turn the premise into chapter structure and pacing beats.",
    },
  },
  {
    id: "fix-pacing",
    category: "structure",
    label: { zh: "修正节奏", en: "Fix Pacing" },
    description: {
      zh: "检查拖沓、跳跃和缺少冲突的位置。",
      en: "Check for drag, jumps, and missing conflict.",
    },
  },
  {
    id: "humanize-prose",
    category: "writing",
    label: { zh: "人味润色", en: "Humanize Prose" },
    description: {
      zh: "减少模板感，保留作者声音。",
      en: "Reduce template texture while preserving author voice.",
    },
  },
  {
    id: "create-character",
    category: "character",
    label: { zh: "创建角色", en: "Create Character" },
    description: {
      zh: "生成可持续发展的角色档案。",
      en: "Create a durable character profile.",
    },
  },
  {
    id: "improve-dialogue",
    category: "character",
    label: { zh: "改善对白", en: "Improve Dialogue" },
    description: {
      zh: "强化角色语气和对白张力。",
      en: "Sharpen voice and tension in dialogue.",
    },
  },
  {
    id: "remove-repetition",
    category: "editing",
    label: { zh: "去除重复", en: "Remove Repetition" },
    description: {
      zh: "找出重复表达、重复解释和弱转场。",
      en: "Find repeated phrasing, explanations, and weak transitions.",
    },
  },
];

export const WORKSPACE_QUALITY_PASS_LABELS = {
  structure: { zh: "结构检查", en: "Structure Pass" },
  continuity: { zh: "连续性检查", en: "Continuity Pass" },
  style: { zh: "风格检查", en: "Style Pass" },
  fact: { zh: "事实检查", en: "Fact Pass" },
  proofreading: { zh: "校对", en: "Proofreading Pass" },
  publishing: { zh: "出版检查", en: "Publishing Pass" },
} as const;

const DEFAULT_GENERATION_SETTINGS: WorkspaceGenerationSettings = {
  genre: "essay",
  tone: "warm, curious, authored",
  pacing: "balanced",
  creativity: 0.62,
  dialogueDensity: 0.25,
  characterDensity: 0.35,
};

function buildDefaultWorkflowState(): WorkspaceWorkflowState {
  return normalizeWorkspaceWorkflowState();
}

type WorkspaceExpansionFields =
  | "outline"
  | "characters"
  | "lore"
  | "styleGuide"
  | "references"
  | "reviewReports"
  | "publishingMetadata"
  | "workflowState"
  | "storyGraph"
  | "skillDock"
  | "versionHistory";
type WorkspaceRequiredFields =
  | "status"
  | "targetReader"
  | "writingGoal";
type NormalizableBookProject = Omit<
  BookProject,
  WorkspaceExpansionFields | WorkspaceRequiredFields
> &
  Partial<Pick<BookProject, WorkspaceExpansionFields | WorkspaceRequiredFields>>;

export function getWritingGenreStrategy(genre: WritingGenre) {
  return WRITING_GENRES.find((item) => item.id === genre) ?? WRITING_GENRES[2];
}

export function buildAntiAIFlavorInstruction(): string {
  return [
    "Avoid robotic transitions and template-like paragraph openings.",
    "Avoid repetitive sentence structures, motivational cliches, and list-like prose.",
    "Do not use 'In conclusion' or over-explain the obvious.",
    "Preserve ambiguity, pauses, uneven emphasis, and a lived-in authorial voice where appropriate.",
    "Prefer specific scenes, concrete nouns, and literary pacing over generic summaries.",
  ].join("\n");
}

export function countWorkspaceReadableUnits(text: string): number {
  const cjkMatches =
    text.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/g) ??
    [];
  const withoutCjk = text.replace(
    /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/g,
    " "
  );
  const wordMatches = withoutCjk.match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu) ?? [];

  return cjkMatches.length + wordMatches.length;
}

export function buildWritingPipelinePrompt(
  project: Pick<
    BookProject,
    | "title"
    | "topic"
    | "genre"
    | "storyBible"
    | "writerMemory"
    | "styleGuide"
    | "generationSettings"
  >,
  stage: WritingPipelineStage
): string {
  const genre = getWritingGenreStrategy(project.genre);
  const stageSpec = WRITING_PIPELINE_STAGES.find((item) => item.id === stage);

  return [
    `Book: ${project.title}`,
    `Topic: ${project.topic}`,
    `Genre: ${genre.label.en}`,
    `Stage: ${stageSpec?.label.en ?? stage}`,
    `Expected output: ${stageSpec?.output ?? "advance the manuscript"}`,
    `Rhythm: ${genre.rhythm}`,
    `Paragraph density: ${genre.paragraphDensity}`,
    `Dialogue ratio: ${genre.dialogueRatio}`,
    `Language style: ${genre.languageStyle}`,
    `Tone: ${project.generationSettings.tone}`,
    `Pacing: ${project.generationSettings.pacing}`,
    `Story Bible premise: ${project.storyBible.premise || "unwritten"}`,
    `Writer voice notes: ${project.writerMemory.voiceNotes || "unwritten"}`,
    `Project style guide tone: ${project.styleGuide.tone || "unwritten"}`,
    `Project style guide avoid: ${project.styleGuide.avoid || "unwritten"}`,
    `Project style guide prefer: ${project.styleGuide.prefer || "unwritten"}`,
    "",
    buildAntiAIFlavorInstruction(),
  ].join("\n");
}

function buildDefaultStoryBible(story?: Story): StoryBible {
  return {
    premise: story?.subtitle || story?.topic || "",
    structure:
      story?.chapters
        ?.filter((chapter) => chapter.layerLevel === story.currentLayer)
        .map((chapter) => `${chapter.order}. ${chapter.title}`)
        .join("\n") ?? "",
    characters: [],
    worldNotes: "",
    narrativeRules:
      "Keep the book authored, concrete, and rhythm-aware. Avoid generic AI explanation.",
    timeline: "",
  };
}

function buildOutlineFromChapters(chapters: BookChapterDraft[]): WorkspaceOutlineNode[] {
  const now = new Date().toISOString();
  return chapters.map((chapter) => ({
    id: `outline-${chapter.id}`,
    type: "chapter",
    title: chapter.title,
    summary: chapter.summary,
    order: chapter.order,
    chapterId: chapter.id,
    updatedAt: now,
  }));
}

function buildDefaultWriterMemory(): WriterMemory {
  return {
    voiceNotes:
      "Prefer a warm, curious, specific voice. Keep imperfections that feel authored.",
    continuityNotes: "",
    stylePreferences: buildAntiAIFlavorInstruction(),
    updatedAt: new Date().toISOString(),
  };
}

function buildDefaultStyleGuide(): WorkspaceStyleGuide {
  return {
    tone: "Warm, curious, authored, and concrete.",
    avoid: buildAntiAIFlavorInstruction(),
    prefer: "Specific scenes, concrete imagery, durable chapter rhythm, and clear author judgment.",
    notes: "",
    updatedAt: new Date().toISOString(),
  };
}

function buildDefaultPublishingMetadata(
  project?: Pick<BookProject, "subtitle" | "topic">
): WorkspacePublishingMetadata {
  return {
    subtitleSuggestion: project?.subtitle,
    description: project?.subtitle ?? project?.topic ?? "",
    introduction: "",
    authorNote: "",
    metadataNotes: "",
    backCoverText: "",
    acknowledgements: "",
    exportFormat: "markdown",
    updatedAt: new Date().toISOString(),
  };
}

function normalizeStyleGuide(styleGuide?: Partial<WorkspaceStyleGuide>) {
  return {
    ...buildDefaultStyleGuide(),
    ...styleGuide,
    updatedAt: styleGuide?.updatedAt ?? new Date().toISOString(),
  };
}

function normalizePublishingMetadata(
  metadata: Partial<WorkspacePublishingMetadata> | undefined,
  project: Pick<BookProject, "subtitle" | "topic">
) {
  return {
    ...buildDefaultPublishingMetadata(project),
    ...metadata,
    exportFormat: metadata?.exportFormat ?? "markdown",
    updatedAt: metadata?.updatedAt ?? new Date().toISOString(),
  };
}

function buildDefaultStoryGraph(
  characters: WorkspaceCharacterProfile[] = [],
  lore: WorkspaceLoreEntry[] = []
): WorkspaceStoryGraph {
  const now = new Date().toISOString();
  const characterNodes = characters.map((character) => ({
    id: `character-${character.id}`,
    type: "character" as const,
    label: character.name || character.role,
    notes: [character.role, character.arc].filter(Boolean).join(" - "),
  }));
  const loreNodes = lore
    .filter((entry) => ["location", "faction", "theme"].includes(entry.type))
    .map((entry) => ({
      id: `lore-${entry.id}`,
      type:
        entry.type === "location"
          ? ("location" as const)
          : entry.type === "faction"
          ? ("organization" as const)
          : ("theme" as const),
      label: entry.title,
      notes: entry.body,
    }));

  return {
    nodes: [...characterNodes, ...loreNodes],
    edges: [],
    updatedAt: now,
  };
}

function chaptersFromStory(story: Story): BookChapterDraft[] {
  const sourceChapters = (story.chapters ?? []).filter(
    (chapter) => chapter.layerLevel === story.currentLayer
  );
  const chapters =
    sourceChapters.length > 0
      ? sourceChapters
      : [
          {
            id: `${story.id}-chapter-1`,
            title: story.title,
            order: 1,
            content:
              story.layers.find((layer) => layer.level === story.currentLayer)
                ?.content ?? "",
            summary: story.subtitle ?? story.topic,
          },
        ];

  return chapters.map((chapter, index) => ({
    id: `draft-${chapter.id}`,
    title: chapter.title || `Chapter ${index + 1}`,
    order: chapter.order ?? index + 1,
    status: chapter.content ? "draft" : "outline",
    stage: chapter.content ? "draft-writing" : "chapter-outline",
    summary: chapter.summary ?? "",
    content: chapter.content ?? "",
    updatedAt: new Date().toISOString(),
  }));
}

export function createBookProjectFromStory(
  story: Story,
  preferences?: UserPreferences
): BookProject {
  const now = new Date().toISOString();
  const genre = preferences?.narrativeStylePreference === "poetic"
    ? "literary-fiction"
    : "essay";
  const chapters = chaptersFromStory(story);
  const outline = buildOutlineFromChapters(chapters);

  return {
    id: uuid(),
    title: story.title,
    subtitle: story.subtitle,
    topic: story.topic,
    language: story.language,
    sourceStoryId: story.id,
    cover: story.cover,
    genre,
    status: chapters.some((chapter) => chapter.content.trim())
      ? "drafting"
      : "planning",
    targetReader: "",
    writingGoal: story.topic,
    chapters,
    outline,
    characters: [],
    lore: [],
    storyBible: buildDefaultStoryBible(story),
    writerMemory: buildDefaultWriterMemory(),
    styleGuide: buildDefaultStyleGuide(),
    references: [],
    reviewReports: [],
    publishingMetadata: buildDefaultPublishingMetadata({
      subtitle: story.subtitle,
      topic: story.topic,
    }),
    workflowState: buildDefaultWorkflowState(),
    storyGraph: buildDefaultStoryGraph(),
    skillDock: WORKSPACE_SKILL_PRESETS,
    versionHistory: [],
    generationSettings: {
      ...DEFAULT_GENERATION_SETTINGS,
      genre,
      narrativeStyle: story.narrativeStyle,
    },
    activeChapterId: chapters[0]?.id,
    createdAt: now,
    updatedAt: now,
  };
}

export function createBlankBookProject(
  language: BookProject["language"],
  uiLanguage: "zh" | "en",
  idea = ""
): BookProject {
  const now = new Date().toISOString();
  const trimmedIdea = idea.trim();
  const title =
    trimmedIdea ||
    (uiLanguage === "zh" ? "未命名图书" : "Untitled Book");
  const chapter: BookChapterDraft = {
    id: uuid(),
    title: uiLanguage === "zh" ? "第一章" : "Chapter One",
    order: 1,
    status: "outline",
    stage: "chapter-outline",
    summary: "",
    content: "",
    updatedAt: now,
  };
  const outline = buildOutlineFromChapters([chapter]);

  return {
    id: uuid(),
    title,
    topic: trimmedIdea,
    language,
    genre: "essay",
    status: "planning",
    targetReader: "",
    writingGoal: trimmedIdea,
    chapters: [chapter],
    outline,
    characters: [],
    lore: [],
    storyBible: {
      ...buildDefaultStoryBible(),
      premise: trimmedIdea,
    },
    writerMemory: buildDefaultWriterMemory(),
    styleGuide: buildDefaultStyleGuide(),
    references: [],
    reviewReports: [],
    publishingMetadata: buildDefaultPublishingMetadata({ topic: trimmedIdea }),
    workflowState: buildDefaultWorkflowState(),
    storyGraph: buildDefaultStoryGraph(),
    skillDock: WORKSPACE_SKILL_PRESETS,
    versionHistory: [],
    generationSettings: DEFAULT_GENERATION_SETTINGS,
    activeChapterId: chapter.id,
    createdAt: now,
    updatedAt: now,
  };
}

export function normalizeBookProject(project: NormalizableBookProject): BookProject {
  const legacyProject = project;
  const fallbackChapter = createBlankBookProject(
    legacyProject.language,
    legacyProject.language.startsWith("zh") ? "zh" : "en"
  ).chapters[0]!;
  const chapters = [
    ...(legacyProject.chapters?.length ? legacyProject.chapters : [fallbackChapter]),
  ].sort(
    (left, right) => left.order - right.order
  );
  const outline =
    legacyProject.outline && legacyProject.outline.length > 0
      ? legacyProject.outline
      : buildOutlineFromChapters(chapters);
  const characters = legacyProject.characters ?? [];
  const lore = legacyProject.lore ?? [];
  const references: WorkspaceReferenceAsset[] = legacyProject.references ?? [];
  const reviewReports: WorkspaceReviewReport[] = legacyProject.reviewReports ?? [];
  const workflowState = normalizeWorkspaceWorkflowState(
    legacyProject.workflowState,
    legacyProject as BookProject
  );

  return syncOutlineWithChapters({
    ...legacyProject,
    status: legacyProject.status ?? "planning",
    targetReader: legacyProject.targetReader ?? "",
    writingGoal: legacyProject.writingGoal ?? legacyProject.topic,
    chapters,
    outline,
    characters,
    lore,
    styleGuide: normalizeStyleGuide(legacyProject.styleGuide),
    references,
    reviewReports,
    publishingMetadata: normalizePublishingMetadata(
      legacyProject.publishingMetadata,
      legacyProject
    ),
    workflowState,
    storyGraph: legacyProject.storyGraph ?? buildDefaultStoryGraph(characters, lore),
    skillDock:
      legacyProject.skillDock && legacyProject.skillDock.length > 0
        ? legacyProject.skillDock
        : WORKSPACE_SKILL_PRESETS,
    versionHistory: legacyProject.versionHistory ?? [],
    generationSettings: {
      ...DEFAULT_GENERATION_SETTINGS,
      ...legacyProject.generationSettings,
      genre: legacyProject.generationSettings?.genre ?? legacyProject.genre,
    },
  });
}

export function syncOutlineWithChapters(project: BookProject): BookProject {
  const existingByChapter = new Map(
    project.outline
      .filter((node) => node.chapterId)
      .map((node) => [node.chapterId, node])
  );
  const customNodes = project.outline.filter((node) => !node.chapterId);
  const now = new Date().toISOString();
  const chapterNodes = project.chapters.map((chapter) => {
    const existing = existingByChapter.get(chapter.id);
    return {
      id: existing?.id ?? `outline-${chapter.id}`,
      type: "chapter" as const,
      title: chapter.title,
      summary: chapter.summary,
      order: chapter.order,
      chapterId: chapter.id,
      updatedAt:
        existing?.title === chapter.title && existing?.summary === chapter.summary
          ? existing.updatedAt
          : now,
    };
  });

  return {
    ...project,
    outline: [...customNodes, ...chapterNodes].sort(
      (left, right) => left.order - right.order
    ),
  };
}

export function duplicateBookChapter(
  project: BookProject,
  chapterId: string,
  uiLanguage: "zh" | "en"
): BookProject {
  const source = project.chapters.find((chapter) => chapter.id === chapterId);
  if (!source) {
    return project;
  }
  const now = new Date().toISOString();
  const sortedChapters = [...project.chapters].sort(
    (left, right) => left.order - right.order
  );
  const sourceIndex = sortedChapters.findIndex((chapter) => chapter.id === chapterId);
  const nextChapter: BookChapterDraft = {
    ...source,
    id: uuid(),
    title:
      uiLanguage === "zh"
        ? `${source.title} 副本`
        : `${source.title} Copy`,
    order: source.order + 1,
    updatedAt: now,
  };
  const chapters = [...sortedChapters];
  chapters.splice(sourceIndex + 1, 0, nextChapter);

  return syncOutlineWithChapters({
    ...project,
    chapters: chapters.map((chapter, index) => ({
      ...chapter,
      order: index + 1,
    })),
    activeChapterId: nextChapter.id,
  });
}

export function moveBookChapter(
  project: BookProject,
  chapterId: string,
  direction: "up" | "down"
): BookProject {
  const chapters = [...project.chapters].sort(
    (left, right) => left.order - right.order
  );
  const index = chapters.findIndex((chapter) => chapter.id === chapterId);
  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || targetIndex < 0 || targetIndex >= chapters.length) {
    return project;
  }

  const [chapter] = chapters.splice(index, 1);
  chapters.splice(targetIndex, 0, chapter);

  return syncOutlineWithChapters({
    ...project,
    chapters: chapters.map((item, nextIndex) => ({
      ...item,
      order: nextIndex + 1,
    })),
  });
}

export function deleteBookChapter(
  project: BookProject,
  chapterId: string,
  uiLanguage: "zh" | "en"
): BookProject {
  if (project.chapters.length <= 1) {
    return project;
  }
  const chapters = project.chapters
    .filter((chapter) => chapter.id !== chapterId)
    .sort((left, right) => left.order - right.order)
    .map((chapter, index) => ({
      ...chapter,
      order: index + 1,
    }));
  const activeChapterId =
    project.activeChapterId === chapterId
      ? chapters[0]?.id
      : project.activeChapterId;

  return syncOutlineWithChapters({
    ...project,
    chapters:
      chapters.length > 0
        ? chapters
        : createBlankBookProject(project.language, uiLanguage).chapters,
    activeChapterId,
  });
}

export function createWorkspaceVersionSnapshot(
  project: BookProject,
  label: string
): WorkspaceVersionSnapshot {
  return {
    id: uuid(),
    label,
    createdAt: new Date().toISOString(),
    payload: {
      title: project.title,
      subtitle: project.subtitle,
      topic: project.topic,
      genre: project.genre,
      status: project.status,
      targetReader: project.targetReader,
      writingGoal: project.writingGoal,
      chapters: project.chapters,
      outline: project.outline,
      characters: project.characters,
      lore: project.lore,
      storyBible: project.storyBible,
      writerMemory: project.writerMemory,
      styleGuide: project.styleGuide,
      references: project.references,
      reviewReports: project.reviewReports,
      publishingMetadata: project.publishingMetadata,
      workflowState: project.workflowState,
      storyGraph: project.storyGraph,
      generationSettings: project.generationSettings,
      activeChapterId: project.activeChapterId,
    },
  };
}

export function restoreWorkspaceVersionSnapshot(
  project: BookProject,
  snapshot: WorkspaceVersionSnapshot
): BookProject {
  return {
    ...project,
    ...snapshot.payload,
    activeChapterId:
      snapshot.payload.activeChapterId &&
      snapshot.payload.chapters.some(
        (chapter) => chapter.id === snapshot.payload.activeChapterId
      )
        ? snapshot.payload.activeChapterId
        : snapshot.payload.chapters[0]?.id,
  };
}

function buildWorkspaceStoryContent(project: BookProject): string {
  return [...project.chapters]
    .sort((left, right) => left.order - right.order)
    .map((chapter) =>
      [`## ${chapter.title}`, chapter.content || chapter.summary]
        .filter(Boolean)
        .join("\n\n")
    )
    .filter(Boolean)
    .join("\n\n");
}

function estimateWorkspaceReadTime(project: BookProject): number {
  const wordCount = project.chapters.reduce(
    (total, chapter) =>
      total +
      countWorkspaceReadableUnits(chapter.content || chapter.summary),
    0
  );

  return Math.max(60, Math.ceil((wordCount / 220) * 60));
}

function normalizeWorkspaceNarrativeStyle(
  narrativeStyle?: WorkspaceGenerationSettings["narrativeStyle"]
): NarrativeStyle {
  return narrativeStyle ?? "story";
}

export function createStoryFromBookProject(project: BookProject): Story {
  const readTime = estimateWorkspaceReadTime(project);
  const content = buildWorkspaceStoryContent(project);
  const narrativeStyle = normalizeWorkspaceNarrativeStyle(
    project.generationSettings.narrativeStyle
  );
  const layer: StoryLayer = {
    id: `${project.id}-workspace-layer`,
    level: 2,
    codeName: "Gosling",
    title: project.title,
    content,
    readTime,
  };

  return {
    id: `workspace-${project.id}`,
    createdAt: project.createdAt,
    topic: project.topic || project.title,
    title: project.title,
    subtitle: project.subtitle,
    language: project.language,
    layers: [layer],
    currentLayer: 2,
    narrativeStyle,
    estimatedReadTime: readTime,
    tags: [],
    curiosityLinks: [],
    isFavorited: false,
    readProgress: 0,
    sourceReferences: project.references
      .map((reference) => reference.sourceUrl || reference.title)
      .filter(Boolean),
    sourceType: "manual",
    parentStoryId: project.sourceStoryId,
    suggestedLayer: 2,
    feedback: [],
    cover: project.cover,
    remixAttribution: project.remixAttribution,
    remixPermission: project.remixPermission,
    sharedUniverse: project.sharedUniverse,
    chapters: project.chapters.map((chapter) => ({
      id: `${project.id}-${chapter.id}`,
      title: chapter.title,
      order: chapter.order,
      layerLevel: 2,
      anchor: chapter.id,
      content: chapter.content,
      summary: chapter.summary,
    })),
    updatedAt: project.updatedAt,
  };
}

export function createWorkspaceQualityReport(
  project: BookProject,
  type: WorkspaceQualityPassType,
  lang: "zh" | "en"
): WorkspaceReviewReport {
  const now = new Date().toISOString();
  const issues = buildQualityIssues(project, type, lang);
  const label = WORKSPACE_QUALITY_PASS_LABELS[type][lang];

  return {
    id: uuid(),
    projectId: project.id,
    type,
    title: label,
    summary:
      issues.length > 0
        ? lang === "zh"
          ? `发现 ${issues.length} 个需要处理的出版管线问题。`
          : `${issues.length} publishing pipeline issues need attention.`
        : lang === "zh"
        ? "没有发现明显问题，可以进入下一步。"
        : "No obvious issues found. This pass is ready to move forward.",
    issues,
    status: issues.length > 0 ? "open" : "resolved",
    createdAt: now,
    updatedAt: now,
  };
}

function buildQualityIssues(
  project: BookProject,
  type: WorkspaceQualityPassType,
  lang: "zh" | "en"
): WorkspaceReviewReport["issues"] {
  const makeIssue = (
    issue: string,
    suggestion: string,
    severity: "low" | "medium" | "high" = "medium",
    chapterId?: string
  ) => ({
    id: uuid(),
    severity,
    chapterId,
    issue,
    suggestion,
    status: "open" as const,
  });
  const chapters = [...project.chapters].sort(
    (left, right) => left.order - right.order
  );
  const manuscriptLength = countWorkspaceReadableUnits(
    chapters.map((chapter) => chapter.content).join("\n\n")
  );
  const issues: WorkspaceReviewReport["issues"] = [];

  if (type === "structure") {
    if (chapters.length < 3) {
      issues.push(
        makeIssue(
          lang === "zh" ? "章节数量偏少。" : "The project has very few chapters.",
          lang === "zh"
            ? "至少规划开场、展开和收束三个章节，避免长文退化为单篇文章。"
            : "Plan at least an opening, development, and closing chapter so the book does not collapse into one article.",
          "medium"
        )
      );
    }
    chapters.forEach((chapter) => {
      if (!chapter.summary.trim()) {
        issues.push(
          makeIssue(
            lang === "zh"
              ? `${chapter.title} 缺少章节目标。`
              : `${chapter.title} has no chapter goal.`,
            lang === "zh"
              ? "先写一句本章要推进什么，再进入正文生成或重写。"
              : "Add one sentence describing what this chapter should advance before drafting or rewriting.",
            "high",
            chapter.id
          )
        );
      }
    });
  }

  if (type === "continuity") {
    if (!project.writerMemory.continuityNotes.trim()) {
      issues.push(
        makeIssue(
          lang === "zh" ? "连续性记忆为空。" : "Continuity memory is empty.",
          lang === "zh"
            ? "记录已经确定的人物、事实、时间线和不能改动的设定。"
            : "Record locked characters, facts, timeline beats, and continuity constraints.",
          "high"
        )
      );
    }
    if (!project.storyBible.timeline.trim() && !project.storyBible.worldNotes.trim()) {
      issues.push(
        makeIssue(
          lang === "zh"
            ? "Story Bible 缺少时间线或世界笔记。"
            : "Story Bible has no timeline or world notes.",
          lang === "zh"
            ? "补充最小时间线或事实约束，避免后续章节互相打架。"
            : "Add a minimal timeline or fact constraints before longer drafting passes.",
          "medium"
        )
      );
    }
  }

  if (type === "style") {
    if (!project.styleGuide.tone.trim() || !project.styleGuide.prefer.trim()) {
      issues.push(
        makeIssue(
          lang === "zh" ? "Style Guide 不完整。" : "Style Guide is incomplete.",
          lang === "zh"
            ? "补齐 Tone、Avoid 和 Prefer，让改写有明确作者声音边界。"
            : "Fill Tone, Avoid, and Prefer so rewrite passes have clear authorial boundaries.",
          "high"
        )
      );
    }
    chapters.forEach((chapter) => {
      if (/(in conclusion|overall|总之|综上)/i.test(chapter.content)) {
        issues.push(
          makeIssue(
            lang === "zh"
              ? `${chapter.title} 出现模板式收束。`
              : `${chapter.title} contains template-like closing language.`,
            lang === "zh"
              ? "改成更具体的场景、动作或未完全闭合的余味。"
              : "Replace it with a more specific scene, action, or lightly unresolved aftertaste.",
            "medium",
            chapter.id
          )
        );
      }
    });
  }

  if (type === "fact") {
    if (project.references.length === 0) {
      issues.push(
        makeIssue(
          lang === "zh" ? "没有引用素材。" : "No reference material is attached.",
          lang === "zh"
            ? "如果这是非虚构或知识类写作，至少加入笔记、来源链接或草稿片段。"
            : "For nonfiction or knowledge writing, attach notes, source links, or draft fragments.",
          project.genre === "novel" || project.genre === "literary-fiction"
            ? "low"
            : "high"
        )
      );
    }
  }

  if (type === "proofreading") {
    chapters.forEach((chapter) => {
      if (/\s{2,}/.test(chapter.content) || /\n{4,}/.test(chapter.content)) {
        issues.push(
          makeIssue(
            lang === "zh"
              ? `${chapter.title} 存在格式空白问题。`
              : `${chapter.title} has spacing or formatting drift.`,
            lang === "zh"
              ? "统一多余空格和段落间距，再进入导出。"
              : "Normalize repeated spaces and paragraph gaps before export.",
            "low",
            chapter.id
          )
        );
      }
      if (!/[.!?。！？]$/.test(chapter.content.trim()) && chapter.content.trim()) {
        issues.push(
          makeIssue(
            lang === "zh"
              ? `${chapter.title} 结尾标点可能缺失。`
              : `${chapter.title} may be missing final punctuation.`,
            lang === "zh"
              ? "检查章节结尾是否完整，必要时补齐标点。"
              : "Check whether the chapter ending is complete and add punctuation if needed.",
            "low",
            chapter.id
          )
        );
      }
    });
  }

  if (type === "publishing") {
    if (manuscriptLength < 800) {
      issues.push(
        makeIssue(
          lang === "zh" ? "正文长度还不像一本可发布小书。" : "The manuscript is still short for a publishable book.",
          lang === "zh"
            ? "继续扩写章节，或明确把它作为短篇/小册子发布。"
            : "Expand chapters further or explicitly publish it as a short booklet.",
          "medium"
        )
      );
    }
    if (!project.publishingMetadata.description.trim()) {
      issues.push(
        makeIssue(
          lang === "zh" ? "缺少图书描述。" : "Book description is missing.",
          lang === "zh"
            ? "补齐一句面向读者的描述，用于导出和发布页。"
            : "Add one reader-facing description for export and publishing surfaces.",
          "high"
        )
      );
    }
  }

  return issues;
}

export function touchBookProject(project: BookProject): BookProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
  };
}
