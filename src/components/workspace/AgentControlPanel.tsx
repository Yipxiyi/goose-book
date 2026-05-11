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
  WRITING_GENRES,
  WRITING_PIPELINE_STAGES,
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
    "world" | "skills" | "plan" | "versions"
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
    <aside className="space-y-4 rounded-[1.5rem] border border-[#E8DED8] bg-white p-4 shadow-[0_14px_32px_rgba(47,43,40,0.06)] dark:border-gray-800 dark:bg-gray-900 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
      <div>
        <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
          {lang === "zh" ? "AI 协作" : "AI Studio"}
        </div>
        <h2 className="mt-1 font-sans text-xl font-black text-[#2F2B28] dark:text-gray-100">
          {lang === "zh" ? "写作控制" : "Writing Controls"}
        </h2>
      </div>

      <div
        className="grid grid-cols-4 gap-1 rounded-[1.25rem] border border-[#E8DED8] bg-[#F6F1EE] p-1 dark:border-gray-700 dark:bg-gray-800"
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
          active={activeSection === "plan"}
          controls="workspace-inspector-plan"
          label={lang === "zh" ? "规划" : "Plan"}
          onClick={() => setActiveSection("plan")}
        />
        <InspectorTab
          active={activeSection === "versions"}
          controls="workspace-inspector-versions"
          label={lang === "zh" ? "版本" : "Versions"}
          onClick={() => setActiveSection("versions")}
        />
      </div>

      {activeSection === "plan" && (
        <div id="workspace-inspector-plan" role="tabpanel">
      <Panel title={lang === "zh" ? "基础设置" : "Controls"}>
        <SelectField
          label={lang === "zh" ? "文体" : "Genre"}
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
        <Field
          label={lang === "zh" ? "语气" : "Tone"}
          value={project.generationSettings.tone}
          onChange={(tone) =>
            onSettingsChange({
              ...project.generationSettings,
              tone,
            })
          }
        />
        <RangeField
          label={lang === "zh" ? "创造性" : "Creativity"}
          value={project.generationSettings.creativity}
          onChange={(creativity) =>
            onSettingsChange({
              ...project.generationSettings,
              creativity,
            })
          }
        />
      </Panel>

      <Panel title={lang === "zh" ? "Story Bible" : "Story Bible"}>
        <TextArea
          label={lang === "zh" ? "核心前提" : "Premise"}
          value={project.storyBible.premise}
          onChange={(premise) => onBibleChange({ ...project.storyBible, premise })}
        />
        <TextArea
          label={lang === "zh" ? "结构" : "Structure"}
          value={project.storyBible.structure}
          onChange={(structure) =>
            onBibleChange({ ...project.storyBible, structure })
          }
        />
        <TextArea
          label={lang === "zh" ? "世界笔记" : "World Notes"}
          value={project.storyBible.worldNotes}
          onChange={(worldNotes) =>
            onBibleChange({ ...project.storyBible, worldNotes })
          }
        />
      </Panel>
        </div>
      )}

      {activeSection === "world" && (
        <div id="workspace-inspector-world" role="tabpanel">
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

      <Panel
        title={lang === "zh" ? "Character Studio" : "Character Studio"}
        actionLabel={lang === "zh" ? "新增角色" : "Add character"}
        onAction={addCharacter}
      >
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
      <div id="workspace-inspector-skills" role="tabpanel">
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

      {activeSection === "versions" && (
      <div id="workspace-inspector-versions" role="tabpanel">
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

      {activeSection === "plan" && (
      <Panel title={lang === "zh" ? "Pipeline" : "Pipeline"}>
        <div className="space-y-2">
          {WRITING_PIPELINE_STAGES.map((stage, index) => (
            <div
              key={stage.id}
              className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="font-sans text-xs font-black text-[#2F2B28] dark:text-gray-100">
                {index + 1}. {stage.label[lang]}
              </div>
              <p className="mt-1 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                {stage.output}
              </p>
            </div>
          ))}
        </div>
      </Panel>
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
          ? "bg-white text-[#2F2B28] shadow-[0_8px_18px_rgba(47,43,40,0.08)] dark:bg-gray-900 dark:text-gray-100"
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

function Field({
  label,
  value,
  onChange,
}: {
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
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
}: {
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
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block min-w-0 flex-1">
      <span className="font-sans text-xs font-black text-[#7D746D]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-2xl border border-[#E8DED8] bg-white px-3 py-2 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function RangeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex justify-between font-sans text-xs font-black text-[#7D746D]">
        <span>{label}</span>
        <span>{Math.round(value * 100)}%</span>
      </span>
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full accent-[#FBB929]"
      />
    </label>
  );
}
