import { v4 as uuid } from "uuid";
import type {
  BookChapterDraft,
  BookProject,
  NarrativeStyle,
  Story,
  StoryLayer,
  StoryBible,
  UserPreferences,
  WriterMemory,
  WritingGenre,
  WritingPipelineStage,
  WorkspaceGenerationSettings,
} from "@/types";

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

const DEFAULT_GENERATION_SETTINGS: WorkspaceGenerationSettings = {
  genre: "essay",
  tone: "warm, curious, authored",
  pacing: "balanced",
  creativity: 0.62,
  dialogueDensity: 0.25,
  characterDensity: 0.35,
};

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

export function buildWritingPipelinePrompt(
  project: Pick<
    BookProject,
    "title" | "topic" | "genre" | "storyBible" | "writerMemory" | "generationSettings"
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

function buildDefaultWriterMemory(): WriterMemory {
  return {
    voiceNotes:
      "Prefer a warm, curious, specific voice. Keep imperfections that feel authored.",
    continuityNotes: "",
    stylePreferences: buildAntiAIFlavorInstruction(),
    updatedAt: new Date().toISOString(),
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

  return {
    id: uuid(),
    title: story.title,
    subtitle: story.subtitle,
    topic: story.topic,
    language: story.language,
    sourceStoryId: story.id,
    cover: story.cover,
    genre,
    chapters,
    storyBible: buildDefaultStoryBible(story),
    writerMemory: buildDefaultWriterMemory(),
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
  uiLanguage: "zh" | "en"
): BookProject {
  const now = new Date().toISOString();
  const title = uiLanguage === "zh" ? "未命名图书" : "Untitled Book";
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

  return {
    id: uuid(),
    title,
    topic: "",
    language,
    genre: "essay",
    chapters: [chapter],
    storyBible: buildDefaultStoryBible(),
    writerMemory: buildDefaultWriterMemory(),
    generationSettings: DEFAULT_GENERATION_SETTINGS,
    activeChapterId: chapter.id,
    createdAt: now,
    updatedAt: now,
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
      (chapter.content || chapter.summary).split(/\s+/).filter(Boolean).length,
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
    sourceReferences: [],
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

export function touchBookProject(project: BookProject): BookProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
  };
}
