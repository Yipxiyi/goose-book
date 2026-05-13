import { v4 as uuid } from "uuid";
import type {
  BookChapterDraft,
  BookProject,
  WorkspaceCharacterProfile,
  WorkspaceSkillPreset,
} from "@/types";
import type { LLMResponse } from "./llm";
import {
  buildAntiAIFlavorInstruction,
  syncOutlineWithChapters,
  touchBookProject,
  WORKSPACE_SKILL_PRESETS,
} from "./writingPipeline";

export type WorkspaceSkillId = WorkspaceSkillPreset["id"];

export interface WorkspaceSkillLLM {
  generate(
    prompt: string,
    maxTokens?: number,
    system?: string
  ): Promise<LLMResponse>;
}

export interface WorkspaceSkillRunInput {
  project: BookProject;
  skillId: WorkspaceSkillId;
  activeChapterId?: string;
  lang: "zh" | "en";
  llm: WorkspaceSkillLLM;
}

export interface WorkspaceSkillRunResult {
  project: BookProject;
  skillId: WorkspaceSkillId;
  baseUpdatedAt: string;
  baseChapterUpdatedAt?: string;
  affectedChapterId?: string;
  output: string;
  message: string;
  usage: Pick<LLMResponse, "inputTokens" | "outputTokens">;
}

export type WorkspaceStructureIssueType =
  | "empty-chapter"
  | "missing-conflict"
  | "uneven-length"
  | "missing-character-memory"
  | "missing-lore";

export interface WorkspaceStructureIssue {
  type: WorkspaceStructureIssueType;
  severity: "low" | "medium" | "high";
  title: string;
  detail: string;
  chapterId?: string;
}

const STRUCTURAL_SKILLS = new Set(["generate-outline", "fix-pacing"]);
const CHAPTER_REWRITE_SKILLS = new Set([
  "draft-chapter",
  "humanize-prose",
  "improve-dialogue",
  "remove-repetition",
]);

export function analyzeWorkspaceStructure(
  project: BookProject
): WorkspaceStructureIssue[] {
  const chapters = [...project.chapters].sort((left, right) => left.order - right.order);
  const issues: WorkspaceStructureIssue[] = [];
  const chapterLengths = chapters.map((chapter) =>
    `${chapter.summary} ${chapter.content}`.trim().length
  );
  const nonEmptyLengths = chapterLengths.filter((length) => length > 0);
  const averageLength =
    nonEmptyLengths.reduce((total, length) => total + length, 0) /
    Math.max(1, nonEmptyLengths.length);

  for (const chapter of chapters) {
    const text = `${chapter.title} ${chapter.summary} ${chapter.content}`.trim();
    if (!chapter.summary.trim() && !chapter.content.trim()) {
      issues.push({
        type: "empty-chapter",
        severity: "high",
        title: "Empty chapter",
        detail: `${chapter.title} has no goal or prose yet.`,
        chapterId: chapter.id,
      });
    }
    if (!hasConflictSignal(`${chapter.summary} ${chapter.content}`)) {
      issues.push({
        type: "missing-conflict",
        severity: "medium",
        title: "Heuristic conflict signal missing",
        detail: `${chapter.title} has no obvious pressure, choice, or tension signal in its goal/prose yet.`,
        chapterId: chapter.id,
      });
    }
  }

  chapterLengths.forEach((length, index) => {
    if (averageLength > 0 && length > averageLength * 2.4) {
      issues.push({
        type: "uneven-length",
        severity: "low",
        title: "Uneven chapter length",
        detail: `${chapters[index]?.title ?? "A chapter"} is much longer than nearby draft material.`,
        chapterId: chapters[index]?.id,
      });
    }
  });

  if (project.characters.length === 0) {
    issues.push({
      type: "missing-character-memory",
      severity: "medium",
      title: "Character memory missing",
      detail: "Character Studio is empty, so AI passes have little durable voice memory.",
    });
  }

  if (project.lore.length === 0 && project.storyBible.worldNotes.trim().length === 0) {
    issues.push({
      type: "missing-lore",
      severity: "low",
      title: "Story Bible is thin",
      detail: "Add world rules, locations, constraints, or timeline notes before long AI passes.",
    });
  }

  return issues;
}

export async function executeWorkspaceSkill({
  project,
  skillId,
  activeChapterId,
  lang,
  llm,
}: WorkspaceSkillRunInput): Promise<WorkspaceSkillRunResult> {
  const skill = WORKSPACE_SKILL_PRESETS.find((item) => item.id === skillId);
  if (!skill) {
    throw new Error(`Unsupported workspace skill: ${skillId}`);
  }

  const activeChapter = getActiveChapter(project, activeChapterId);
  const prompt = buildWorkspaceSkillPrompt(project, skill, activeChapter, lang);
  const response = await llm.generate(
    prompt,
    1800,
    "You are Goose Book's writing collaborator. Return only the requested manuscript or editorial note. Preserve the author's intent."
  );
  const content = response.content.trim();
  const nextProject = applyWorkspaceSkillResult(
    project,
    skill,
    activeChapter,
    content,
    lang
  );

  return {
    project: touchBookProject(syncOutlineWithChapters(nextProject)),
    skillId,
    baseUpdatedAt: project.updatedAt,
    baseChapterUpdatedAt: activeChapter?.updatedAt,
    affectedChapterId: activeChapter?.id,
    output: content,
    message:
      lang === "zh"
        ? `${skill.label.zh} 已完成`
        : `${skill.label.en} complete`,
    usage: {
      inputTokens: response.inputTokens,
      outputTokens: response.outputTokens,
    },
  };
}

export function mergeWorkspaceSkillResult(
  latestProject: BookProject,
  result: WorkspaceSkillRunResult
): BookProject {
  const skill = WORKSPACE_SKILL_PRESETS.find((item) => item.id === result.skillId);
  if (!skill) {
    return latestProject;
  }

  if (CHAPTER_REWRITE_SKILLS.has(result.skillId) && result.affectedChapterId) {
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
      result.baseChapterUpdatedAt ?? result.baseUpdatedAt;
    if (latestChapter?.updatedAt && latestChapter.updatedAt > baseChapterUpdatedAt) {
      return appendSkillNote(
        latestProject,
        skill,
        [
          "AI rewrite was not applied because the chapter changed while the skill was running.",
          result.output,
        ].join("\n\n")
      );
    }
    return touchBookProject(
      syncOutlineWithChapters({
        ...latestProject,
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
        activeChapterId: latestProject.activeChapterId ?? result.affectedChapterId,
      })
    );
  }

  if (result.skillId === "create-character") {
    const existingIds = new Set(latestProject.characters.map((character) => character.id));
    const generatedCharacters = result.project.characters.filter(
      (character) => !existingIds.has(character.id)
    );
    const existingNodeIds = new Set(latestProject.storyGraph.nodes.map((node) => node.id));
    const generatedNodes = result.project.storyGraph.nodes.filter(
      (node) => !existingNodeIds.has(node.id)
    );
    return touchBookProject({
      ...latestProject,
      characters: [...latestProject.characters, ...generatedCharacters],
      storyGraph: {
        ...latestProject.storyGraph,
        nodes: [...latestProject.storyGraph.nodes, ...generatedNodes],
        updatedAt: new Date().toISOString(),
      },
    });
  }

  return touchBookProject({
    ...appendSkillNote(
      result.skillId === "generate-outline"
        ? {
            ...latestProject,
            storyBible: {
              ...latestProject.storyBible,
              structure: result.project.storyBible.structure,
            },
          }
        : latestProject,
      skill,
      result.output
    ),
  });
}

function appendSkillNote(
  project: BookProject,
  skill: WorkspaceSkillPreset,
  note: string
): BookProject {
  return touchBookProject({
    ...project,
    writerMemory: {
      ...project.writerMemory,
      continuityNotes: [
        project.writerMemory.continuityNotes,
        `[${skill.label.en} - ${new Date().toISOString()}]\n${note}`,
      ]
        .filter(Boolean)
        .join("\n\n"),
      updatedAt: new Date().toISOString(),
    },
  });
}

function getActiveChapter(project: BookProject, activeChapterId?: string) {
  return (
    project.chapters.find((chapter) => chapter.id === activeChapterId) ??
    project.chapters.find((chapter) => chapter.id === project.activeChapterId) ??
    project.chapters[0] ??
    null
  );
}

function buildWorkspaceSkillPrompt(
  project: BookProject,
  skill: WorkspaceSkillPreset,
  activeChapter: BookChapterDraft | null,
  lang: "zh" | "en"
) {
  const structureIssues = analyzeWorkspaceStructure(project)
    .slice(0, 6)
    .map((issue) => `- ${issue.title}: ${issue.detail}`)
    .join("\n");
  const characterMemory = project.characters
    .map((character) =>
      [character.name, character.role, character.motivations, character.flaws, character.arc]
        .filter(Boolean)
        .join(" | ")
    )
    .join("\n");
  const loreMemory = project.lore
    .map((entry) => `${entry.type}: ${entry.title} - ${entry.body}`)
    .join("\n");
  const referenceMemory = project.references
    .map((entry) =>
      [entry.kind, entry.title, entry.sourceUrl, entry.body].filter(Boolean).join(" | ")
    )
    .join("\n");
  const previousChapters = project.chapters
    .filter((chapter) => chapter.id !== activeChapter?.id)
    .sort((left, right) => left.order - right.order)
    .map((chapter) =>
      `${chapter.order}. ${chapter.title}\nGoal: ${
        chapter.summary || "unwritten"
      }\nExcerpt: ${(chapter.content || "").slice(0, 900) || "[empty]"}`
    )
    .join("\n\n");

  return [
    `Skill: ${skill.label.en}`,
    `UI language: ${lang}`,
    `Book: ${project.title}`,
    `Topic: ${project.topic || "unwritten"}`,
    `Genre: ${project.genre}`,
    `Tone: ${project.generationSettings.tone}`,
    `Pacing: ${project.generationSettings.pacing}`,
    `Story Bible premise: ${project.storyBible.premise || "unwritten"}`,
    `Story Bible structure: ${project.storyBible.structure || "unwritten"}`,
    `World notes: ${project.storyBible.worldNotes || "unwritten"}`,
    `Writer voice: ${project.writerMemory.voiceNotes || "unwritten"}`,
    `Style guide tone: ${project.styleGuide.tone || "unwritten"}`,
    `Style guide avoid: ${project.styleGuide.avoid || "unwritten"}`,
    `Style guide prefer: ${project.styleGuide.prefer || "unwritten"}`,
    `Characters:\n${characterMemory || "none"}`,
    `Lore:\n${loreMemory || "none"}`,
    `Reference material:\n${referenceMemory || "none"}`,
    `Previous chapters:\n${previousChapters || "none"}`,
    `Structure signals:\n${structureIssues || "none"}`,
    activeChapter
      ? `Active chapter: ${activeChapter.title}\nGoal: ${
          activeChapter.summary || "unwritten"
        }\nCurrent prose:\n${activeChapter.content || "[empty]"}`
      : "Active chapter: none",
    "",
    getSkillInstruction(skill.id),
    "",
    buildAntiAIFlavorInstruction(),
  ].join("\n");
}

function getSkillInstruction(skillId: string) {
  if (skillId === "draft-chapter") {
    return "Draft the active chapter prose from the chapter goal and book memory. Return only manuscript prose, with no headings or commentary.";
  }
  if (skillId === "generate-outline") {
    return "Return a concise chapter outline with numbered chapters and scene beats. Do not include commentary.";
  }
  if (skillId === "fix-pacing") {
    return "Return editorial pacing notes only: friction points, missing conflict, where to slow down, where to cut.";
  }
  if (skillId === "humanize-prose") {
    return "Rewrite the active chapter prose so it feels authored, specific, and less template-like. Return only revised prose.";
  }
  if (skillId === "create-character") {
    return "Return one durable character profile with name, role, desire, flaw, speech style, and arc.";
  }
  if (skillId === "improve-dialogue") {
    return "Rewrite the active chapter prose with sharper character voice and dialogue tension. Return only revised prose.";
  }
  if (skillId === "remove-repetition") {
    return "Rewrite the active chapter prose to remove repeated phrasing and redundant explanation. Return only revised prose.";
  }
  return "Return the requested writing improvement.";
}

function hasConflictSignal(text: string) {
  const normalized = text.toLowerCase();
  const positiveSignals = [
    "conflict",
    "tension",
    "risk",
    "choice",
    "crisis",
    "pressure",
    "阻力",
    "冲突",
    "张力",
    "风险",
    "选择",
  ];
  const negatedSignals = [
    "no clear conflict",
    "without conflict",
    "no conflict",
    "没有冲突",
    "缺少冲突",
    "无冲突",
  ];

  if (negatedSignals.some((signal) => normalized.includes(signal))) {
    return false;
  }

  return positiveSignals.some((signal) => normalized.includes(signal));
}

function applyWorkspaceSkillResult(
  project: BookProject,
  skill: WorkspaceSkillPreset,
  activeChapter: BookChapterDraft | null,
  content: string,
  lang: "zh" | "en"
): BookProject {
  if (STRUCTURAL_SKILLS.has(skill.id)) {
    return applyStructuralResult(project, skill, content);
  }

  if (skill.id === "create-character") {
    return addGeneratedCharacter(project, content, lang);
  }

  if (CHAPTER_REWRITE_SKILLS.has(skill.id) && activeChapter) {
    const nextStage =
      skill.id === "draft-chapter"
        ? "draft-writing"
        : skill.id === "humanize-prose"
        ? "humanization-pass"
        : "rewrite-pass";
    return {
      ...project,
      chapters: project.chapters.map((chapter) =>
        chapter.id === activeChapter.id
          ? {
              ...chapter,
              content,
              status: skill.id === "draft-chapter" ? "draft" : "revising",
              stage: nextStage,
              updatedAt: new Date().toISOString(),
            }
          : chapter
      ),
      activeChapterId: activeChapter.id,
    };
  }

  return applyStructuralResult(project, skill, content);
}

function applyStructuralResult(
  project: BookProject,
  skill: WorkspaceSkillPreset,
  content: string
): BookProject {
  const now = new Date().toISOString();
  const label = `[${skill.label.en} - ${now}]`;
  const nextNotes = [project.writerMemory.continuityNotes, `${label}\n${content}`]
    .filter(Boolean)
    .join("\n\n");

  return {
    ...project,
    storyBible:
      skill.id === "generate-outline"
        ? {
            ...project.storyBible,
            structure: content,
          }
        : project.storyBible,
    writerMemory: {
      ...project.writerMemory,
      continuityNotes: nextNotes,
      updatedAt: now,
    },
  };
}

function addGeneratedCharacter(
  project: BookProject,
  content: string,
  lang: "zh" | "en"
): BookProject {
  const now = new Date().toISOString();
  const character: WorkspaceCharacterProfile = {
    id: uuid(),
    name: extractCharacterName(content) ?? (lang === "zh" ? "AI 角色" : "AI Character"),
    role: lang === "zh" ? "AI 生成角色" : "AI-generated character",
    appearance: "",
    occupation: "",
    fears: "",
    desires: "",
    motivations: content,
    flaws: "",
    speechStyle: "",
    relationships: "",
    arc: content,
    secrets: "",
    development: content,
    updatedAt: now,
  };

  return {
    ...project,
    characters: [...project.characters, character],
    storyGraph: {
      ...project.storyGraph,
      nodes: [
        ...project.storyGraph.nodes,
        {
          id: `character-${character.id}`,
          type: "character",
          label: character.name,
          notes: character.role,
        },
      ],
      updatedAt: now,
    },
  };
}

function extractCharacterName(content: string) {
  const nameLine = content
    .split("\n")
    .map((line) => line.trim())
    .find((line) => /^(name|姓名|角色名)\s*[:：]/i.test(line));

  return nameLine?.replace(/^(name|姓名|角色名)\s*[:：]\s*/i, "").trim();
}
