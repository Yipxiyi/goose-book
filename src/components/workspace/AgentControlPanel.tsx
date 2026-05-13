import { useMemo, useState } from "react";
import {
  ArrowCounterClockwise,
  GitBranch,
  Plus,
  Sparkle,
  Trash,
} from "@phosphor-icons/react";
import {
  countWorkspaceReadableUnits,
  createWorkspaceQualityReport,
  STORY_BIBLE_GENRES,
  WORKSPACE_QUALITY_PASS_LABELS,
  WRITING_GENRES,
} from "@/lib/services/writingPipeline";
import { analyzeWorkspaceStructure } from "@/lib/services/workspaceSkills";
import type {
  BookChapterDraft,
  BookProject,
  StoryBible,
  WorkspaceCharacterProfile,
  WorkspaceLoreEntry,
  WorkspaceLoreEntryType,
  WorkspaceStoryGraphNodeType,
  WorkspaceGenerationSettings,
  WorkspaceQualityPassType,
  WorkspaceReferenceAssetKind,
  WorkspaceReviewIssueStatus,
  WorkspaceSnapshotPayload,
  WriterMemory,
  WritingGenre,
} from "@/types";

interface AgentControlPanelProps {
  project: BookProject;
  lang: "zh" | "en";
  onSettingsChange: (settings: WorkspaceGenerationSettings) => void;
  onBibleChange: (storyBible: StoryBible) => void;
  onWriterMemoryChange: (writerMemory: WriterMemory) => void;
  onProjectChange: (project: BookProject) => void;
  onCreateSnapshot: () => void;
  onRestoreSnapshot: (snapshotId: string) => void;
  onRunSkill: (skillId: string) => void;
  runningSkillId?: string | null;
  skillMessage?: string;
}

const loreTypes: Array<{ value: WorkspaceLoreEntryType; zh: string; en: string }> = [
  { value: "world-rule", zh: "世界规则", en: "World Rule" },
  { value: "timeline", zh: "时间线", en: "Timeline" },
  { value: "location", zh: "地点", en: "Location" },
  { value: "faction", zh: "组织", en: "Faction" },
  { value: "theme", zh: "主题", en: "Theme" },
  { value: "constraint", zh: "写作约束", en: "Constraint" },
];

const referenceKinds: Array<{
  value: WorkspaceReferenceAssetKind;
  zh: string;
  en: string;
}> = [
  { value: "markdown", zh: "Markdown", en: "Markdown" },
  { value: "note", zh: "笔记", en: "Note" },
  { value: "draft-fragment", zh: "草稿片段", en: "Draft Fragment" },
  { value: "generated-story", zh: "生成故事", en: "Generated Story" },
  { value: "link", zh: "链接", en: "Link" },
];

const qualityPasses: WorkspaceQualityPassType[] = [
  "structure",
  "continuity",
  "style",
  "fact",
  "publishing",
];

const levelOptions = [
  { value: 0.1, zh: "很低", en: "Very Low" },
  { value: 0.3, zh: "偏低", en: "Low" },
  { value: 0.5, zh: "适中", en: "Medium" },
  { value: 0.7, zh: "偏高", en: "High" },
  { value: 0.9, zh: "很高", en: "Very High" },
];

export function AgentControlPanel({
  project,
  lang,
  onSettingsChange,
  onBibleChange,
  onWriterMemoryChange,
  onProjectChange,
  onCreateSnapshot,
  onRestoreSnapshot,
  onRunSkill,
  runningSkillId,
  skillMessage,
}: AgentControlPanelProps) {
  const updateProject = (nextProject: BookProject) => onProjectChange(nextProject);
  const [compareSnapshotId, setCompareSnapshotId] = useState("");
  const [activeSection, setActiveSection] = useState<
    "world" | "skills" | "plan" | "review" | "publish" | "versions"
  >("world");
  const compareSnapshot =
    project.versionHistory.find((snapshot) => snapshot.id === compareSnapshotId) ??
    project.versionHistory[0] ??
    null;
  const versionCompare = useMemo(
    () =>
      compareSnapshot
        ? compareWorkspaceVersions(compareSnapshot.payload, project, lang)
        : null,
    [compareSnapshot, project, lang]
  );
  const structureIssues = useMemo(
    () => analyzeWorkspaceStructure(project).slice(0, 5),
    [project]
  );
  const isStoryBibleEnabled = STORY_BIBLE_GENRES.has(
    project.generationSettings.genre
  );

  const updateProjectMeta = (patch: Partial<BookProject>) => {
    updateProject({
      ...project,
      ...patch,
    });
  };

  const addReference = () => {
    const now = new Date().toISOString();
    updateProject({
      ...project,
      references: [
        ...project.references,
        {
          id: crypto.randomUUID(),
          kind: "note",
          title: lang === "zh" ? "新参考素材" : "New Reference",
          body: "",
          updatedAt: now,
        },
      ],
    });
  };

  const updateReference = (
    referenceId: string,
    patch: Partial<BookProject["references"][number]>
  ) => {
    const now = new Date().toISOString();
    updateProject({
      ...project,
      references: project.references.map((reference) =>
        reference.id === referenceId
          ? { ...reference, ...patch, updatedAt: now }
          : reference
      ),
    });
  };

  const removeReference = (referenceId: string) => {
    updateProject({
      ...project,
      references: project.references.filter(
        (reference) => reference.id !== referenceId
      ),
    });
  };

  const runQualityPass = (type: WorkspaceQualityPassType) => {
    const report = createWorkspaceQualityReport(project, type, lang);
    updateProject({
      ...project,
      status: "reviewing",
      reviewReports: [report, ...project.reviewReports].slice(0, 20),
    });
  };

  const updateReviewIssue = (
    reportId: string,
    issueId: string,
    status: WorkspaceReviewIssueStatus
  ) => {
    const now = new Date().toISOString();
    updateProject({
      ...project,
      reviewReports: project.reviewReports.map((report) => {
        if (report.id !== reportId) {
          return report;
        }
        const issues = report.issues.map((issue) =>
          issue.id === issueId ? { ...issue, status } : issue
        );
        const openIssueCount = issues.filter((issue) => issue.status === "open")
          .length;
        return {
          ...report,
          issues,
          status: openIssueCount === 0 ? "resolved" : "open",
          updatedAt: now,
        };
      }),
    });
  };

  const addCharacter = () => {
    const now = new Date().toISOString();
    const character: WorkspaceCharacterProfile = {
      id: crypto.randomUUID(),
      name: lang === "zh" ? "未命名角色" : "Unnamed Character",
      role: lang === "zh" ? "角色定位" : "Role",
      appearance: "",
      occupation: "",
      fears: "",
      desires: "",
      motivations: "",
      flaws: "",
      speechStyle: "",
      relationships: "",
      arc: "",
      secrets: "",
      development: "",
      updatedAt: now,
    };

    updateProject({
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
    });
  };

  const updateCharacter = (
    characterId: string,
    patch: Partial<WorkspaceCharacterProfile>
  ) => {
    const now = new Date().toISOString();
    const characters = project.characters.map((character) =>
      character.id === characterId
        ? { ...character, ...patch, updatedAt: now }
        : character
    );
    const updatedCharacter = characters.find((character) => character.id === characterId);

    updateProject({
      ...project,
      characters,
      storyGraph: {
        ...project.storyGraph,
        nodes: project.storyGraph.nodes.map((node) =>
          node.id === `character-${characterId}` && updatedCharacter
            ? {
                ...node,
                label: updatedCharacter.name || updatedCharacter.role,
                notes: [updatedCharacter.role, updatedCharacter.arc]
                  .filter(Boolean)
                  .join(" - "),
              }
            : node
        ),
        updatedAt: now,
      },
    });
  };

  const removeCharacter = (characterId: string) => {
    updateProject({
      ...project,
      characters: project.characters.filter((character) => character.id !== characterId),
      storyGraph: {
        ...project.storyGraph,
        nodes: project.storyGraph.nodes.filter(
          (node) => node.id !== `character-${characterId}`
        ),
        edges: project.storyGraph.edges.filter(
          (edge) =>
            edge.sourceId !== `character-${characterId}` &&
            edge.targetId !== `character-${characterId}`
        ),
        updatedAt: new Date().toISOString(),
      },
    });
  };

  const addLore = () => {
    const now = new Date().toISOString();
    const entry: WorkspaceLoreEntry = {
      id: crypto.randomUUID(),
      type: "world-rule",
      title: lang === "zh" ? "新设定" : "New Lore",
      body: "",
      updatedAt: now,
    };

    updateProject({
      ...project,
      lore: [...project.lore, entry],
    });
  };

  const updateLore = (entryId: string, patch: Partial<WorkspaceLoreEntry>) => {
    const now = new Date().toISOString();
    const lore = project.lore.map((entry) =>
      entry.id === entryId ? { ...entry, ...patch, updatedAt: now } : entry
    );
    const updatedEntry = lore.find((entry) => entry.id === entryId);
    const graphNodeId = `lore-${entryId}`;
    const graphType = getGraphTypeForLore(updatedEntry?.type);
    const nodes = project.storyGraph.nodes.some((node) => node.id === graphNodeId)
      ? project.storyGraph.nodes
          .map((node) =>
            node.id === graphNodeId && updatedEntry && graphType
              ? {
                  ...node,
                  type: graphType,
                  label: updatedEntry.title,
                  notes: updatedEntry.body,
                }
              : node
          )
          .filter((node) => node.id !== graphNodeId || Boolean(graphType))
      : updatedEntry && graphType
      ? [
          ...project.storyGraph.nodes,
          {
            id: graphNodeId,
            type: graphType,
            label: updatedEntry.title,
            notes: updatedEntry.body,
          },
        ]
      : project.storyGraph.nodes;

    updateProject({
      ...project,
      lore,
      storyGraph: {
        ...project.storyGraph,
        nodes,
        updatedAt: now,
      },
    });
  };

  const removeLore = (entryId: string) => {
    updateProject({
      ...project,
      lore: project.lore.filter((entry) => entry.id !== entryId),
      storyGraph: {
        ...project.storyGraph,
        nodes: project.storyGraph.nodes.filter((node) => node.id !== `lore-${entryId}`),
        edges: project.storyGraph.edges.filter(
          (edge) =>
            edge.sourceId !== `lore-${entryId}` && edge.targetId !== `lore-${entryId}`
        ),
        updatedAt: new Date().toISOString(),
      },
    });
  };

  return (
    <aside className="space-y-4 rounded-[1.5rem] border border-[#E8DED8] bg-white p-4 shadow-[0_14px_32px_rgba(47,43,40,0.06)] dark:border-gray-800 dark:bg-gray-900 xl:max-h-[calc(100vh-12rem)] xl:overflow-y-auto">
      <div>
        <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
          {lang === "zh" ? "AI 协作" : "AI Studio"}
        </div>
        <h2 className="mt-1 font-sans text-xl font-black text-[#2F2B28] dark:text-gray-100">
          {lang === "zh" ? "写作控制" : "Writing Controls"}
        </h2>
      </div>

      <div
        className="grid grid-cols-3 gap-1 rounded-[1.25rem] border border-[#E8DED8] bg-[#F6F1EE] p-1 dark:border-gray-700 dark:bg-gray-800 sm:grid-cols-6"
        role="tablist"
        aria-label={lang === "zh" ? "Workspace 检查器" : "Workspace inspector"}
      >
        <InspectorTab
          active={activeSection === "world"}
          controls="workspace-inspector-world"
          label={lang === "zh" ? "世界" : "World"}
          onClick={() => setActiveSection("world")}
        />
        <InspectorTab
          active={activeSection === "skills"}
          controls="workspace-inspector-skills"
          label={lang === "zh" ? "技能" : "Skills"}
          onClick={() => setActiveSection("skills")}
        />
        <InspectorTab
          active={activeSection === "review"}
          controls="workspace-inspector-review"
          label={lang === "zh" ? "检查" : "Review"}
          onClick={() => setActiveSection("review")}
        />
        <InspectorTab
          active={activeSection === "plan"}
          controls="workspace-inspector-plan"
          label={lang === "zh" ? "规划" : "Plan"}
          onClick={() => setActiveSection("plan")}
        />
        <InspectorTab
          active={activeSection === "publish"}
          controls="workspace-inspector-publish"
          label={lang === "zh" ? "出版" : "Publish"}
          onClick={() => setActiveSection("publish")}
        />
        <InspectorTab
          active={activeSection === "versions"}
          controls="workspace-inspector-versions"
          label={lang === "zh" ? "版本" : "Versions"}
          onClick={() => setActiveSection("versions")}
        />
      </div>

      {activeSection === "plan" && (
        <div id="workspace-inspector-plan" role="tabpanel" className="space-y-4">
      <Panel title={lang === "zh" ? "项目设定" : "Project Setup"}>
        <SelectField
          label={lang === "zh" ? "状态" : "Status"}
          value={project.status}
          onChange={(status) =>
            updateProjectMeta({ status: status as BookProject["status"] })
          }
          options={[
            { value: "planning", label: lang === "zh" ? "规划中" : "Planning" },
            { value: "drafting", label: lang === "zh" ? "写作中" : "Drafting" },
            { value: "reviewing", label: lang === "zh" ? "检查中" : "Reviewing" },
            { value: "publishing", label: lang === "zh" ? "出版准备" : "Publishing" },
            { value: "completed", label: lang === "zh" ? "已完成" : "Completed" },
          ]}
        />
        <Field
          label={lang === "zh" ? "目标读者" : "Target Reader"}
          help={
            lang === "zh"
              ? "这本书主要写给谁。"
              : "Who this book is primarily written for."
          }
          value={project.targetReader ?? ""}
          onChange={(targetReader) => updateProjectMeta({ targetReader })}
        />
        <TextArea
          label={lang === "zh" ? "写作目标" : "Writing Goal"}
          help={
            lang === "zh"
              ? "定义完成后希望读者带走什么。"
              : "Define what the reader should carry away when the book is finished."
          }
          value={project.writingGoal ?? ""}
          onChange={(writingGoal) => updateProjectMeta({ writingGoal })}
        />
      </Panel>

      <Panel title={lang === "zh" ? "Style Guide" : "Style Guide"}>
        <TextArea
          label={lang === "zh" ? "语气" : "Tone"}
          value={project.styleGuide.tone}
          onChange={(tone) =>
            updateProjectMeta({
              styleGuide: {
                ...project.styleGuide,
                tone,
                updatedAt: new Date().toISOString(),
              },
            })
          }
        />
        <TextArea
          label={lang === "zh" ? "避免" : "Avoid"}
          value={project.styleGuide.avoid}
          onChange={(avoid) =>
            updateProjectMeta({
              styleGuide: {
                ...project.styleGuide,
                avoid,
                updatedAt: new Date().toISOString(),
              },
            })
          }
        />
        <TextArea
          label={lang === "zh" ? "偏好" : "Prefer"}
          value={project.styleGuide.prefer}
          onChange={(prefer) =>
            updateProjectMeta({
              styleGuide: {
                ...project.styleGuide,
                prefer,
                updatedAt: new Date().toISOString(),
              },
            })
          }
        />
      </Panel>

      <Panel
        title={lang === "zh" ? "参考素材" : "References"}
        actionLabel={lang === "zh" ? "新增参考素材" : "Add reference"}
        onAction={addReference}
      >
        {project.references.map((reference) => (
          <div
            key={reference.id}
            className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
          >
            <div className="mb-2 flex items-center gap-2">
              <SelectField
                label={lang === "zh" ? "类型" : "Kind"}
                value={reference.kind}
                onChange={(kind) =>
                  updateReference(reference.id, {
                    kind: kind as WorkspaceReferenceAssetKind,
                  })
                }
                options={referenceKinds.map((item) => ({
                  value: item.value,
                  label: lang === "zh" ? item.zh : item.en,
                }))}
              />
              <IconButton
                label={lang === "zh" ? "删除参考素材" : "Delete reference"}
                onClick={() => removeReference(reference.id)}
                danger
              >
                <Trash size={14} weight="bold" />
              </IconButton>
            </div>
            <Field
              label={lang === "zh" ? "标题" : "Title"}
              value={reference.title}
              onChange={(title) => updateReference(reference.id, { title })}
            />
            <Field
              label={lang === "zh" ? "来源链接" : "Source URL"}
              value={reference.sourceUrl ?? ""}
              onChange={(sourceUrl) =>
                updateReference(reference.id, {
                  sourceUrl: sourceUrl.trim() || undefined,
                })
              }
            />
            <TextArea
              label={lang === "zh" ? "内容" : "Body"}
              value={reference.body}
              onChange={(body) => updateReference(reference.id, { body })}
            />
          </div>
        ))}
        {project.references.length === 0 && (
          <EmptyState>
            {lang === "zh"
              ? "还没有参考素材。非虚构或知识类写作建议添加来源、笔记或草稿片段。"
              : "No references yet. Non-fiction or knowledge writing should include sources, notes, or draft fragments."}
          </EmptyState>
        )}
      </Panel>

      <Panel title={lang === "zh" ? "基础设置" : "Controls"}>
        <SelectField
          label={lang === "zh" ? "文体" : "Genre"}
          help={
            lang === "zh"
              ? "决定 AI 的结构判断、段落密度和是否显示 Story Bible。"
              : "Controls AI structure, prose density, and whether Story Bible is shown."
          }
          value={project.generationSettings.genre}
          onChange={(value) =>
            onSettingsChange({
              ...project.generationSettings,
              genre: value as WritingGenre,
            })
          }
          options={WRITING_GENRES.map((genre) => ({
            value: genre.id,
            label: genre.label[lang],
          }))}
        />
        <SelectField
          label={lang === "zh" ? "节奏" : "Pacing"}
          help={
            lang === "zh"
              ? "控制章节推进速度，不等于生成速度。"
              : "Controls narrative movement, not API speed."
          }
          value={project.generationSettings.pacing}
          onChange={(value) =>
            onSettingsChange({
              ...project.generationSettings,
              pacing: value as WorkspaceGenerationSettings["pacing"],
            })
          }
          options={[
            { value: "quiet", label: lang === "zh" ? "安静" : "Quiet" },
            { value: "balanced", label: lang === "zh" ? "平衡" : "Balanced" },
            { value: "page-turner", label: lang === "zh" ? "推进感" : "Page-turner" },
            { value: "lyrical", label: lang === "zh" ? "抒情" : "Lyrical" },
          ]}
        />
        <LevelField
          label={lang === "zh" ? "创造性" : "Creativity"}
          help={
            lang === "zh"
              ? "越高越容易出现意外转折；越低越贴近既有设定。"
              : "Higher adds more surprise; lower follows the existing plan more closely."
          }
          value={project.generationSettings.creativity}
          onChange={(creativity) =>
            onSettingsChange({
              ...project.generationSettings,
              creativity,
            })
          }
          lang={lang}
        />
        <LevelField
          label={lang === "zh" ? "对白密度" : "Dialogue Density"}
          help={
            lang === "zh"
              ? "控制章节里角色对话的比例。非叙事文体建议保持低档。"
              : "Controls how much dialogue appears in the chapter. Keep low for non-fictional forms."
          }
          value={project.generationSettings.dialogueDensity}
          onChange={(dialogueDensity) =>
            onSettingsChange({
              ...project.generationSettings,
              dialogueDensity,
            })
          }
          lang={lang}
        />
        <LevelField
          label={lang === "zh" ? "角色密度" : "Character Density"}
          help={
            lang === "zh"
              ? "控制人物、视角或叙事主体的存在感。"
              : "Controls how strongly characters, perspectives, or subjects appear."
          }
          value={project.generationSettings.characterDensity}
          onChange={(characterDensity) =>
            onSettingsChange({
              ...project.generationSettings,
              characterDensity,
            })
          }
          lang={lang}
        />
      </Panel>

      {isStoryBibleEnabled && (
        <Panel title={lang === "zh" ? "Story Bible" : "Story Bible"}>
          <p className="font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
            {lang === "zh"
              ? "Story Bible 用来固定世界观、人物关系、时间线和叙事规则，适合小说、传记、回忆录、旅行日记等需要连续性的文体。"
              : "Story Bible keeps world rules, relationships, timeline, and narrative constraints stable for continuity-heavy genres."}
          </p>
          <TextArea
            label={lang === "zh" ? "核心前提" : "Premise"}
            help={
              lang === "zh"
                ? "一句话说明这本书真正要写什么。"
                : "One sentence for what this book is really about."
            }
            value={project.storyBible.premise}
            onChange={(premise) => onBibleChange({ ...project.storyBible, premise })}
          />
          <TextArea
            label={lang === "zh" ? "结构" : "Structure"}
            help={
              lang === "zh"
                ? "章节顺序、主线转折和重要场景。"
                : "Chapter order, main turns, and key scenes."
            }
            value={project.storyBible.structure}
            onChange={(structure) =>
              onBibleChange({ ...project.storyBible, structure })
            }
          />
          <TextArea
            label={lang === "zh" ? "世界笔记" : "World Notes"}
            help={
              lang === "zh"
                ? "角色、地点、规则、时间线等不能前后冲突的信息。"
                : "Characters, places, rules, and timeline details that must stay consistent."
            }
            value={project.storyBible.worldNotes}
            onChange={(worldNotes) =>
              onBibleChange({ ...project.storyBible, worldNotes })
            }
          />
        </Panel>
      )}

      <Panel title={lang === "zh" ? "Writer Memory" : "Writer Memory"}>
        <p className="font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
          {lang === "zh"
            ? "Writer Memory 是本书的长期写作记忆。它不会替你发布内容，而是让 AI 续写时记住作者声音、前文设定和需要避免的重复。适合写下“保持什么”和“不要再犯什么”。"
            : "Writer Memory is long-running book memory. It does not publish for you; it helps AI remember voice, continuity, and repeated mistakes to avoid."}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextArea
            label={lang === "zh" ? "写作风格" : "Writing Style"}
            help={
              lang === "zh"
                ? "长期规则：句子质感、表达禁区和作者偏好。"
                : "Durable rules for sentence texture, avoidances, and author preferences."
            }
            value={project.writerMemory.voiceNotes}
            onChange={(voiceNotes) =>
              onWriterMemoryChange({
                ...project.writerMemory,
                voiceNotes,
                updatedAt: new Date().toISOString(),
              })
            }
          />
          <TextArea
            label={lang === "zh" ? "语气" : "Tone"}
            help={
              lang === "zh"
                ? "本书当前气质：温暖、克制、幽默或观察感。"
                : "The current book mood: warm, restrained, witty, or observational."
            }
            value={project.generationSettings.tone}
            onChange={(tone) =>
              onSettingsChange({
                ...project.generationSettings,
                tone,
              })
            }
          />
        </div>
        <TextArea
          label={lang === "zh" ? "连续性记忆" : "Continuity Notes"}
          help={
            lang === "zh"
              ? "记录角色、事实、时间线和前文已经发生的事情。"
              : "Record characters, facts, timeline, and what has already happened."
          }
          value={project.writerMemory.continuityNotes}
          onChange={(continuityNotes) =>
            onWriterMemoryChange({
              ...project.writerMemory,
              continuityNotes,
              updatedAt: new Date().toISOString(),
            })
          }
        />
      </Panel>
        </div>
      )}

      {activeSection === "world" && (
        <div id="workspace-inspector-world" role="tabpanel" className="space-y-4">
      <Panel title={lang === "zh" ? "动态大纲" : "Dynamic Outline"}>
        <div className="space-y-2">
          {project.outline.map((node) => (
            <div
              key={node.id}
              className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="font-sans text-xs font-black uppercase tracking-[0.08em] text-[#7D746D]">
                {node.type}
              </div>
              <div className="mt-1 font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                {node.order}. {node.title}
              </div>
              {node.summary && (
                <p className="mt-1 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                  {node.summary}
                </p>
              )}
            </div>
          ))}
        </div>
      </Panel>

      {isStoryBibleEnabled && (
        <>
          <Panel
            title={lang === "zh" ? "Character Studio" : "Character Studio"}
            actionLabel={lang === "zh" ? "新增角色" : "Add character"}
            onAction={addCharacter}
          >
            <p className="font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
              {lang === "zh"
                ? "用于管理长篇连续叙事里的角色、动机、缺陷和对白风格，让 AI 续写时保持人物一致。"
                : "Manages characters, motivations, flaws, and speech style so continuity-heavy drafts stay consistent."}
            </p>
            <div className="space-y-3">
              {project.characters.map((character) => (
                <div
                  key={character.id}
                  className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Field
                      label={lang === "zh" ? "姓名" : "Name"}
                      value={character.name}
                      onChange={(name) => updateCharacter(character.id, { name })}
                    />
                    <IconButton
                      label={lang === "zh" ? "删除角色" : "Delete character"}
                      onClick={() => removeCharacter(character.id)}
                      danger
                    >
                      <Trash size={14} weight="bold" />
                    </IconButton>
                  </div>
                  <Field
                    label={lang === "zh" ? "角色定位" : "Role"}
                    value={character.role}
                    onChange={(role) => updateCharacter(character.id, { role })}
                  />
                  <TextArea
                    label={lang === "zh" ? "动机" : "Motivations"}
                    value={character.motivations}
                    onChange={(motivations) =>
                      updateCharacter(character.id, { motivations })
                    }
                  />
                  <TextArea
                    label={lang === "zh" ? "缺陷" : "Flaws"}
                    value={character.flaws}
                    onChange={(flaws) => updateCharacter(character.id, { flaws })}
                  />
                  <TextArea
                    label={lang === "zh" ? "人物弧光" : "Character arc"}
                    value={character.arc}
                    onChange={(arc) => updateCharacter(character.id, { arc })}
                  />
                  <TextArea
                    label={lang === "zh" ? "对白风格" : "Speech style"}
                    value={character.speechStyle}
                    onChange={(speechStyle) =>
                      updateCharacter(character.id, { speechStyle })
                    }
                  />
                </div>
              ))}
              {project.characters.length === 0 && <EmptyState>{emptyText(lang)}</EmptyState>}
            </div>
          </Panel>

          <Panel
            title={lang === "zh" ? "Lore" : "Lore"}
            actionLabel={lang === "zh" ? "新增设定" : "Add lore"}
            onAction={addLore}
          >
            <p className="font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
              {lang === "zh"
                ? "用于记录世界规则、地点、组织、时间线和写作约束，避免长篇内容前后冲突。"
                : "Stores world rules, locations, factions, timelines, and constraints to prevent continuity conflicts."}
            </p>
            <div className="space-y-3">
              {project.lore.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <SelectField
                      label={lang === "zh" ? "类型" : "Type"}
                      value={entry.type}
                      onChange={(type) =>
                        updateLore(entry.id, { type: type as WorkspaceLoreEntryType })
                      }
                      options={loreTypes.map((item) => ({
                        value: item.value,
                        label: lang === "zh" ? item.zh : item.en,
                      }))}
                    />
                    <IconButton
                      label={lang === "zh" ? "删除设定" : "Delete lore"}
                      onClick={() => removeLore(entry.id)}
                      danger
                    >
                      <Trash size={14} weight="bold" />
                    </IconButton>
                  </div>
                  <Field
                    label={lang === "zh" ? "标题" : "Title"}
                    value={entry.title}
                    onChange={(title) => updateLore(entry.id, { title })}
                  />
                  <TextArea
                    label={lang === "zh" ? "内容" : "Body"}
                    value={entry.body}
                    onChange={(body) => updateLore(entry.id, { body })}
                  />
                </div>
              ))}
              {project.lore.length === 0 && <EmptyState>{emptyText(lang)}</EmptyState>}
            </div>
          </Panel>
        </>
      )}

      <Panel title={lang === "zh" ? "Story Graph" : "Story Graph"}>
        <div className="grid grid-cols-2 gap-2">
          <Metric label={lang === "zh" ? "节点" : "Nodes"} value={project.storyGraph.nodes.length} />
          <Metric label={lang === "zh" ? "关系" : "Edges"} value={project.storyGraph.edges.length} />
        </div>
        <div className="space-y-2">
          {project.storyGraph.nodes.slice(0, 8).map((node) => (
            <div
              key={node.id}
              className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="flex items-center gap-2 font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                <GitBranch size={14} weight="bold" />
                {node.label}
              </div>
              <div className="mt-1 font-sans text-[0.7rem] font-black uppercase tracking-[0.08em] text-[#7D746D]">
                {node.type}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title={lang === "zh" ? "结构分析" : "Structure Signals"}>
        <div className="space-y-2">
          {structureIssues.map((issue) => (
            <div
              key={`${issue.type}-${issue.chapterId ?? "project"}`}
              className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                  {issue.title}
                </span>
                <span className="rounded-full bg-white px-2 py-1 font-sans text-[0.65rem] font-black uppercase tracking-[0.08em] text-[#7D746D] dark:bg-gray-900">
                  {issue.severity}
                </span>
              </div>
              <p className="mt-1 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                {issue.detail}
              </p>
            </div>
          ))}
          {structureIssues.length === 0 && (
            <EmptyState>
              {lang === "zh"
                ? "启发式扫描暂无明显信号；深度判断请运行结构类技能。"
                : "No heuristic signals found; run a structure skill for deeper judgment."}
            </EmptyState>
          )}
        </div>
      </Panel>
        </div>
      )}

      {activeSection === "skills" && (
      <div id="workspace-inspector-skills" role="tabpanel" className="space-y-4">
      <Panel title={lang === "zh" ? "Goose Skills" : "Goose Skills"}>
        {skillMessage && (
          <p className="rounded-2xl border border-[#E8DED8] bg-[#FFF5D6] p-3 font-sans text-xs leading-5 text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
            {skillMessage}
          </p>
        )}
        <div className="grid gap-2">
          {project.skillDock.map((skill) => (
            <button
              key={skill.id}
              type="button"
              onClick={() => onRunSkill(skill.id)}
              disabled={Boolean(runningSkillId)}
              className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 text-left transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] disabled:cursor-wait disabled:opacity-70 dark:border-gray-700 dark:bg-gray-800"
              title={skill.description[lang]}
            >
              <span className="flex items-center gap-2 font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                <Sparkle size={14} weight="bold" />
                {runningSkillId === skill.id
                  ? lang === "zh"
                    ? "处理中"
                    : "Running"
                  : skill.label[lang]}
              </span>
              <span className="mt-1 block font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                {skill.description[lang]}
              </span>
            </button>
          ))}
        </div>
      </Panel>
      </div>
      )}

      {activeSection === "review" && (
      <div id="workspace-inspector-review" role="tabpanel" className="space-y-4">
      <Panel title={lang === "zh" ? "Quality Passes" : "Quality Passes"}>
        <p className="font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
          {lang === "zh"
            ? "运行结构、连续性、风格、事实和出版检查。结果会保存为可处理的报告，不会自动改写正文。"
            : "Run structure, continuity, style, fact, and publishing checks. Reports are saved as actionable notes and never rewrite prose automatically."}
        </p>
        <div className="grid gap-2">
          {qualityPasses.map((passType) => (
            <button
              key={passType}
              type="button"
              onClick={() => runQualityPass(passType)}
              className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 text-left transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800"
            >
              <span className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                {WORKSPACE_QUALITY_PASS_LABELS[passType][lang]}
              </span>
              <span className="mt-1 block font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                {passType === "structure"
                  ? lang === "zh"
                    ? "检查章节顺序、空章节和结构缺口。"
                    : "Checks chapter order, empty chapters, and structural gaps."
                  : passType === "continuity"
                  ? lang === "zh"
                    ? "检查时间线、记忆和前后设定。"
                    : "Checks timeline, memory, and continuity constraints."
                  : passType === "style"
                  ? lang === "zh"
                    ? "检查作者声音和 AI 味。"
                    : "Checks authorial voice and AI-like phrasing."
                  : passType === "fact"
                  ? lang === "zh"
                    ? "检查引用素材和事实支撑。"
                    : "Checks reference material and factual support."
                  : lang === "zh"
                  ? "检查描述、长度和导出准备度。"
                  : "Checks description, manuscript length, and export readiness."}
              </span>
            </button>
          ))}
        </div>
      </Panel>

      <Panel title={lang === "zh" ? "检查报告" : "Review Reports"}>
        {project.reviewReports.map((report) => (
          <div
            key={report.id}
            className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                  {report.title}
                </div>
                <p className="mt-1 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                  {report.summary}
                </p>
              </div>
              <span className="rounded-full bg-white px-2 py-1 font-sans text-[0.65rem] font-black uppercase tracking-[0.08em] text-[#7D746D] dark:bg-gray-900">
                {report.status}
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {report.issues.map((issue) => (
                <div
                  key={issue.id}
                  className="rounded-2xl border border-[#E8DED8] bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-xs font-black uppercase tracking-[0.08em] text-[#E89B00]">
                      {issue.severity}
                    </span>
                    <span className="font-sans text-[0.7rem] font-bold text-[#7D746D]">
                      {issue.status}
                    </span>
                  </div>
                  <p className="mt-2 font-sans text-sm font-black leading-5 text-[#2F2B28] dark:text-gray-100">
                    {issue.issue}
                  </p>
                  <p className="mt-1 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                    {issue.suggestion}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <IssueButton
                      label={lang === "zh" ? "标记已处理" : "Apply"}
                      onClick={() =>
                        updateReviewIssue(report.id, issue.id, "applied")
                      }
                    />
                    <IssueButton
                      label={lang === "zh" ? "忽略" : "Ignore"}
                      onClick={() =>
                        updateReviewIssue(report.id, issue.id, "ignored")
                      }
                    />
                    <IssueButton
                      label={lang === "zh" ? "手动编辑" : "Edit Manually"}
                      onClick={() => {
                        if (issue.chapterId) {
                          updateProjectMeta({ activeChapterId: issue.chapterId });
                        }
                      }}
                    />
                    <IssueButton
                      label={lang === "zh" ? "重新打开" : "Reopen"}
                      onClick={() =>
                        updateReviewIssue(report.id, issue.id, "open")
                      }
                    />
                  </div>
                </div>
              ))}
              {report.issues.length === 0 && (
                <EmptyState>
                  {lang === "zh" ? "这次检查没有发现问题。" : "This pass found no issues."}
                </EmptyState>
              )}
            </div>
          </div>
        ))}
        {project.reviewReports.length === 0 && (
          <EmptyState>
            {lang === "zh" ? "还没有检查报告。" : "No review reports yet."}
          </EmptyState>
        )}
      </Panel>
      </div>
      )}

      {activeSection === "publish" && (
      <div id="workspace-inspector-publish" role="tabpanel" className="space-y-4">
      <Panel title={lang === "zh" ? "Publishing Preparation" : "Publishing Preparation"}>
        <TextArea
          label={lang === "zh" ? "图书描述" : "Book Description"}
          value={project.publishingMetadata.description}
          onChange={(description) =>
            updateProjectMeta({
              status: "publishing",
              publishingMetadata: {
                ...project.publishingMetadata,
                description,
                updatedAt: new Date().toISOString(),
              },
            })
          }
        />
        <TextArea
          label={lang === "zh" ? "引言" : "Introduction"}
          value={project.publishingMetadata.introduction}
          onChange={(introduction) =>
            updateProjectMeta({
              publishingMetadata: {
                ...project.publishingMetadata,
                introduction,
                updatedAt: new Date().toISOString(),
              },
            })
          }
        />
        <TextArea
          label={lang === "zh" ? "封底文案" : "Back Cover Text"}
          value={project.publishingMetadata.backCoverText}
          onChange={(backCoverText) =>
            updateProjectMeta({
              publishingMetadata: {
                ...project.publishingMetadata,
                backCoverText,
                updatedAt: new Date().toISOString(),
              },
            })
          }
        />
        <TextArea
          label={lang === "zh" ? "致谢" : "Acknowledgements"}
          value={project.publishingMetadata.acknowledgements}
          onChange={(acknowledgements) =>
            updateProjectMeta({
              publishingMetadata: {
                ...project.publishingMetadata,
                acknowledgements,
                updatedAt: new Date().toISOString(),
              },
            })
          }
        />
        <SelectField
          label={lang === "zh" ? "导出格式" : "Export Format"}
          value={project.publishingMetadata.exportFormat}
          onChange={(exportFormat) =>
            updateProjectMeta({
              publishingMetadata: {
                ...project.publishingMetadata,
                exportFormat: exportFormat as BookProject["publishingMetadata"]["exportFormat"],
                updatedAt: new Date().toISOString(),
              },
            })
          }
          options={[
            { value: "markdown", label: "Markdown" },
            { value: "epub", label: "EPUB" },
            { value: "pdf", label: "PDF" },
          ]}
        />
        <p className="font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
          {lang === "zh"
            ? "导出按钮在顶部图书工具栏。发布版本仍走现有 Publish Edition，私有草稿、参考素材和检查报告不会进入公开版本。"
            : "Use the top book toolbar to export. Publish Edition still uses the existing public flow; private drafts, references, and review reports are not included in public editions."}
        </p>
      </Panel>
      </div>
      )}

      {activeSection === "versions" && (
      <div id="workspace-inspector-versions" role="tabpanel" className="space-y-4">
      <Panel title={lang === "zh" ? "版本历史" : "Version History"}>
        <button
          type="button"
          onClick={onCreateSnapshot}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00]"
        >
          <Plus size={16} weight="bold" />
          {lang === "zh" ? "创建快照" : "Create Snapshot"}
        </button>
        <div className="space-y-2">
          {project.versionHistory.map((snapshot) => (
            <button
              key={snapshot.id}
              type="button"
              onClick={() => onRestoreSnapshot(snapshot.id)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 text-left font-sans transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800"
            >
              <span>
                <span className="block text-sm font-black text-[#2F2B28] dark:text-gray-100">
                  {snapshot.label}
                </span>
                <span className="block text-xs text-[#7D746D] dark:text-gray-400">
                  {new Date(snapshot.createdAt).toLocaleString()}
                </span>
              </span>
              <ArrowCounterClockwise size={16} weight="bold" />
            </button>
          ))}
          {project.versionHistory.length === 0 && (
            <EmptyState>{lang === "zh" ? "还没有快照。" : "No snapshots yet."}</EmptyState>
          )}
        </div>
        {project.versionHistory.length > 0 && (
          <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800">
            <SelectField
              label={lang === "zh" ? "对比快照" : "Compare snapshot"}
              value={compareSnapshot?.id ?? ""}
              onChange={setCompareSnapshotId}
              options={project.versionHistory.map((snapshot) => ({
                value: snapshot.id,
                label: snapshot.label,
              }))}
            />
            {versionCompare && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Metric
                  label={lang === "zh" ? "字数差" : "Words delta"}
                  value={versionCompare.wordDelta}
                />
                <Metric
                  label={lang === "zh" ? "章节差" : "Chapters delta"}
                  value={versionCompare.chapterDelta}
                />
                <div className="col-span-2 rounded-2xl border border-[#E8DED8] bg-white p-3 font-sans text-xs leading-5 text-[#7D746D] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                  <span className="font-black text-[#2F2B28] dark:text-gray-100">
                    {lang === "zh" ? "变化章节" : "Changed chapters"}
                  </span>
                  <span className="mt-1 block">
                    {versionCompare.changedChapters.length > 0
                      ? versionCompare.changedChapters.join(", ")
                      : lang === "zh"
                      ? "没有检测到正文变化。"
                      : "No prose changes detected."}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </Panel>
      </div>
      )}

    </aside>
  );
}

function getGraphTypeForLore(
  type?: WorkspaceLoreEntryType
): WorkspaceStoryGraphNodeType | null {
  if (type === "location") {
    return "location";
  }
  if (type === "faction") {
    return "organization";
  }
  if (type === "theme") {
    return "theme";
  }
  if (type === "timeline") {
    return "event";
  }
  return null;
}

function emptyText(lang: "zh" | "en") {
  return lang === "zh" ? "还没有内容。" : "Nothing here yet.";
}

function InspectorTab({
  active,
  controls,
  label,
  onClick,
}: {
  active: boolean;
  controls: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={controls}
      onClick={onClick}
      className={`min-w-0 rounded-2xl px-2 py-2 font-sans text-xs font-black transition-all active:scale-[0.98] ${
        active
          ? "bg-[#FBB929] text-[#2F2B28] shadow-[0_8px_18px_rgba(232,155,0,0.18)] dark:bg-[#FBB929] dark:text-[#2F2B28]"
          : "text-[#7D746D] hover:bg-white/70 hover:text-[#2F2B28] dark:text-gray-300 dark:hover:bg-gray-900/70"
      }`}
    >
      {label}
    </button>
  );
}

function compareWorkspaceVersions(
  snapshot: WorkspaceSnapshotPayload,
  current: BookProject,
  lang: "zh" | "en"
) {
  const snapshotWords = countChapterWords(snapshot.chapters);
  const currentWords = countChapterWords(current.chapters);
  const changedChapters = current.chapters
    .filter((chapter) => {
      const snapshotChapter = snapshot.chapters.find((item) => item.id === chapter.id);
      return (
        !snapshotChapter ||
        snapshotChapter.title !== chapter.title ||
        snapshotChapter.summary !== chapter.summary ||
        snapshotChapter.content !== chapter.content ||
        snapshotChapter.order !== chapter.order
      );
    })
    .map((chapter) => chapter.title);
  const removedChapters = snapshot.chapters
    .filter(
      (snapshotChapter) =>
        !current.chapters.some((chapter) => chapter.id === snapshotChapter.id)
    )
    .map((chapter) =>
      lang === "zh" ? `${chapter.title} - 已删除` : `${chapter.title} - removed`
    );

  return {
    wordDelta: currentWords - snapshotWords,
    chapterDelta: current.chapters.length - snapshot.chapters.length,
    changedChapters: [...changedChapters, ...removedChapters],
  };
}

function countChapterWords(chapters: BookChapterDraft[]) {
  return chapters.reduce((total, chapter) => {
    const text = `${chapter.title} ${chapter.summary} ${chapter.content}`;
    return total + countWorkspaceReadableUnits(text);
  }, 0);
}

function Panel({
  title,
  children,
  actionLabel,
  onAction,
}: {
  title: string;
  children: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <section className="rounded-[1.25rem] border border-[#E8DED8] bg-[#FEFCF9] p-3 dark:border-gray-700 dark:bg-gray-950">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
          {title}
        </h3>
        {onAction && actionLabel && (
          <button
            type="button"
            onClick={onAction}
            aria-label={actionLabel}
            title={actionLabel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8DED8] bg-white text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            <Plus size={14} weight="bold" />
          </button>
        )}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-[#E8DED8] p-3 font-sans text-xs leading-5 text-[#7D746D] dark:border-gray-700 dark:text-gray-400">
      {children}
    </p>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800">
      <div className="font-sans text-[0.7rem] font-black uppercase tracking-[0.08em] text-[#7D746D]">
        {label}
      </div>
      <div className="mt-1 font-sans text-2xl font-black text-[#2F2B28] dark:text-gray-100">
        {value}
      </div>
    </div>
  );
}

function IconButton({
  children,
  label,
  danger,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all active:scale-[0.96] ${
        danger
          ? "border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-300"
          : "border-[#E8DED8] text-[#7D746D] hover:border-[#FBB929] hover:bg-white hover:text-[#2F2B28] dark:border-gray-700 dark:text-gray-300"
      }`}
    >
      {children}
    </button>
  );
}

function IssueButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-3 py-1.5 font-sans text-[0.7rem] font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
    >
      {label}
    </button>
  );
}

function Field({
  help,
  label,
  value,
  onChange,
}: {
  help?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0 flex-1">
      <span className="font-sans text-xs font-black text-[#7D746D]">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-2xl border border-[#E8DED8] bg-white px-3 py-2 font-sans text-sm text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
      />
      {help && (
        <span className="mt-1 block font-sans text-[0.7rem] leading-4 text-[#7D746D] dark:text-gray-400">
          {help}
        </span>
      )}
    </label>
  );
}

function TextArea({
  help,
  label,
  value,
  onChange,
}: {
  help?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="font-sans text-xs font-black text-[#7D746D]">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-24 w-full resize-none rounded-2xl border border-[#E8DED8] bg-white px-3 py-2 font-sans text-sm leading-6 text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
      />
      {help && (
        <span className="mt-1 block font-sans text-[0.7rem] leading-4 text-[#7D746D] dark:text-gray-400">
          {help}
        </span>
      )}
    </label>
  );
}

function SelectField({
  help,
  label,
  value,
  onChange,
  options,
}: {
  help?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block min-w-0 flex-1">
      <span className="font-sans text-xs font-black text-[#7D746D]">{label}</span>
      <span className="relative mt-1 block">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full appearance-none rounded-2xl border border-[#E8DED8] bg-white px-3 py-2 pr-10 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-1/2 h-2 w-2 -translate-y-2/3 rotate-45 border-b-2 border-r-2 border-[#7D746D] dark:border-gray-400"
        />
      </span>
      {help && (
        <span className="mt-1 block font-sans text-[0.7rem] leading-4 text-[#7D746D] dark:text-gray-400">
          {help}
        </span>
      )}
    </label>
  );
}

function LevelField({
  help,
  lang,
  label,
  value,
  onChange,
}: {
  help?: string;
  lang: "zh" | "en";
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const selected =
    levelOptions.reduce((closest, option) =>
      Math.abs(option.value - value) < Math.abs(closest.value - value)
        ? option
        : closest
    ) ?? levelOptions[2];

  return (
    <div className="block">
      <span className="flex justify-between font-sans text-xs font-black text-[#7D746D]">
        <span>{label}</span>
        <span>{lang === "zh" ? selected.zh : selected.en}</span>
      </span>
      <div className="mt-2 grid grid-cols-5 gap-1 rounded-2xl border border-[#E8DED8] bg-white p-1 dark:border-gray-700 dark:bg-gray-900">
        {levelOptions.map((option) => {
          const active = option.value === selected.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={`min-w-0 rounded-xl px-1.5 py-2 font-sans text-[0.68rem] font-black transition-colors ${
                active
                  ? "bg-[#FBB929] text-[#2F2B28]"
                  : "text-[#7D746D] hover:bg-[#FFF5D6] hover:text-[#2F2B28] dark:text-gray-300"
              }`}
            >
              {lang === "zh" ? option.zh : option.en}
            </button>
          );
        })}
      </div>
      {help && (
        <span className="mt-1 block font-sans text-[0.7rem] leading-4 text-[#7D746D] dark:text-gray-400">
          {help}
        </span>
      )}
    </div>
  );
}
