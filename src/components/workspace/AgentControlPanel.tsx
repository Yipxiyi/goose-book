import { useEffect, useMemo, useState } from "react";
import {
  ArrowCounterClockwise,
  DownloadSimple,
  Plus,
  ShareNetwork,
  Sparkle,
  Trash,
} from "@phosphor-icons/react";
import {
  WORKSPACE_QUALITY_PASS_LABELS,
  WRITING_GENRES,
  countWorkspaceReadableUnits,
  getRecommendedWorkflowActions,
  getWorkflowPhaseLabel,
  getWorkflowStepsForProject,
} from "@/lib/services";
import type {
  BookChapterDraft,
  BookProject,
  StoryBible,
  WorkspaceGenerationSettings,
  WorkspaceReferenceAssetKind,
  WorkspaceReviewIssueStatus,
  WorkspaceWorkflowActionId,
  WorkspaceWorkflowPhase,
  WorkspaceWorkflowStepId,
  WriterMemory,
  WritingGenre,
} from "@/types";

interface AgentControlPanelProps {
  project: BookProject;
  activeChapter: BookChapterDraft | null;
  lang: "zh" | "en";
  onSettingsChange: (settings: WorkspaceGenerationSettings) => void;
  onBibleChange: (storyBible: StoryBible) => void;
  onWriterMemoryChange: (writerMemory: WriterMemory) => void;
  onProjectChange: (project: BookProject) => void;
  onCreateSnapshot: () => void;
  onRestoreSnapshot: (snapshotId: string) => void;
  onRunWorkflowAction: (actionId: WorkspaceWorkflowActionId) => void;
  onExportBook: () => void;
  onPublishBook: () => void;
  runningActionId?: WorkspaceWorkflowActionId | null;
  skillMessage?: string;
}

const PHASES: WorkspaceWorkflowPhase[] = ["plan", "write", "review", "publish"];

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

export function AgentControlPanel({
  project,
  activeChapter,
  lang,
  onSettingsChange,
  onBibleChange,
  onWriterMemoryChange,
  onProjectChange,
  onCreateSnapshot,
  onRestoreSnapshot,
  onRunWorkflowAction,
  onExportBook,
  onPublishBook,
  runningActionId,
  skillMessage,
}: AgentControlPanelProps) {
  const [activePhase, setActivePhase] = useState<WorkspaceWorkflowPhase>(
    project.workflowState.currentPhase
  );
  const [activeStepId, setActiveStepId] = useState<WorkspaceWorkflowStepId>(
    project.workflowState.currentStepId
  );
  const steps = useMemo(() => getWorkflowStepsForProject(project), [project]);
  const visibleSteps = steps.filter(
    (step) => step.visible && step.phase === activePhase
  );
  const activeStep =
    steps.find((step) => step.id === activeStepId && step.visible) ??
    visibleSteps[0] ??
    steps.find((step) => step.visible);
  const recommendedActions = useMemo(
    () => getRecommendedWorkflowActions(project, activeChapter),
    [project, activeChapter]
  );
  const readableUnits = useMemo(
    () =>
      project.chapters.reduce(
        (total, chapter) =>
          total + countWorkspaceReadableUnits(chapter.content || chapter.summary),
        0
      ),
    [project.chapters]
  );

  useEffect(() => {
    setActivePhase(project.workflowState.currentPhase);
    setActiveStepId(project.workflowState.currentStepId);
  }, [project.workflowState.currentPhase, project.workflowState.currentStepId]);

  const updateProject = (patch: Partial<BookProject>) =>
    onProjectChange({ ...project, ...patch });

  const updateWorkflowStep = (stepId: WorkspaceWorkflowStepId) => {
    const phase = steps.find((step) => step.id === stepId)?.phase ?? activePhase;
    setActiveStepId(stepId);
    setActivePhase(phase);
    updateProject({
      workflowState: {
        ...project.workflowState,
        currentStepId: stepId,
        currentPhase: phase,
        updatedAt: new Date().toISOString(),
      },
    });
  };

  const addReference = () => {
    updateProject({
      references: [
        ...project.references,
        {
          id: crypto.randomUUID(),
          kind: "note",
          title: lang === "zh" ? "新参考素材" : "New Reference",
          body: "",
          updatedAt: new Date().toISOString(),
        },
      ],
    });
  };

  const updateReference = (
    referenceId: string,
    patch: Partial<BookProject["references"][number]>
  ) => {
    updateProject({
      references: project.references.map((reference) =>
        reference.id === referenceId
          ? { ...reference, ...patch, updatedAt: new Date().toISOString() }
          : reference
      ),
    });
  };

  const removeReference = (referenceId: string) => {
    updateProject({
      references: project.references.filter((reference) => reference.id !== referenceId),
    });
  };

  const updateReviewIssue = (
    reportId: string,
    issueId: string,
    status: WorkspaceReviewIssueStatus
  ) => {
    updateProject({
      reviewReports: project.reviewReports.map((report) => {
        if (report.id !== reportId) {
          return report;
        }
        const issues = report.issues.map((issue) =>
          issue.id === issueId ? { ...issue, status } : issue
        );
        return {
          ...report,
          issues,
          status: issues.some((issue) => issue.status === "open")
            ? "open"
            : "resolved",
          updatedAt: new Date().toISOString(),
        };
      }),
    });
  };

  return (
    <aside className="space-y-4 rounded-[1.5rem] border border-[#E8DED8] bg-white p-4 shadow-[0_14px_32px_rgba(47,43,40,0.06)] dark:border-gray-800 dark:bg-gray-900 xl:max-h-[calc(100vh-12rem)] xl:overflow-y-auto">
      <header>
        <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
          {lang === "zh" ? "Workflow Sidebar" : "Workflow Sidebar"}
        </div>
        <h2 className="mt-1 font-sans text-xl font-black text-[#2F2B28] dark:text-gray-100">
          {activeStep?.label[lang] ?? (lang === "zh" ? "写作流程" : "Writing Flow")}
        </h2>
        <p className="mt-2 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
          {activeStep?.description[lang] ??
            (lang === "zh"
              ? "AI 会根据当前图书上下文推荐下一步。"
              : "AI recommends the next step from the current book context.")}
        </p>
      </header>

      <section className="rounded-[1.25rem] border border-[#E8DED8] bg-[#F6F1EE] p-2 dark:border-gray-700 dark:bg-gray-800">
        <div
          className="grid grid-cols-4 gap-1"
          role="tablist"
          aria-label={lang === "zh" ? "写作阶段" : "Workflow phases"}
        >
          {PHASES.map((phase) => (
            <button
              key={phase}
              type="button"
              role="tab"
              aria-selected={activePhase === phase}
              onClick={() => {
                setActivePhase(phase);
                const firstStep = steps.find(
                  (step) => step.visible && step.phase === phase
                );
                if (firstStep) {
                  updateWorkflowStep(firstStep.id);
                }
              }}
              className={`rounded-2xl px-2 py-2 font-sans text-[0.7rem] font-black uppercase transition-colors ${
                activePhase === phase
                  ? "bg-[#FBB929] text-[#2F2B28] shadow-[0_8px_18px_rgba(232,155,0,0.18)]"
                  : "text-[#7D746D] hover:bg-white/70 hover:text-[#2F2B28] dark:text-gray-300 dark:hover:bg-gray-900/70"
              }`}
            >
              {getWorkflowPhaseLabel(phase, lang)}
            </button>
          ))}
        </div>
      </section>

      <Panel title={lang === "zh" ? "推荐下一步" : "Recommended Next"}>
        <div className="grid gap-2">
          {recommendedActions.slice(0, 3).map((action) => (
            <ActionButton
              key={`${action.stepId}-${action.id}`}
              actionId={action.id}
              label={action.label[lang]}
              description={action.description[lang]}
              primary={action.primary}
              running={runningActionId === action.id}
              disabled={Boolean(runningActionId)}
              onClick={() => onRunWorkflowAction(action.id)}
            />
          ))}
        </div>
        {skillMessage && (
          <p className="rounded-2xl border border-[#E8DED8] bg-[#FFF5D6] p-3 font-sans text-xs leading-5 text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
            {skillMessage}
          </p>
        )}
        {project.workflowState.lastRun && (
          <p className="font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
            {project.workflowState.lastRun.title}:{" "}
            {project.workflowState.lastRun.summary}
          </p>
        )}
      </Panel>

      <Panel title={lang === "zh" ? "流程步骤" : "Workflow Steps"}>
        <div className="space-y-2">
          {visibleSteps.map((step) => {
            const active = activeStep?.id === step.id;
            const completed = project.workflowState.completedStepIds.includes(step.id);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => updateWorkflowStep(step.id)}
                className={`w-full rounded-2xl border p-3 text-left transition-colors ${
                  active
                    ? "border-[#FBB929] bg-[#FFF5D6]"
                    : "border-[#E8DED8] bg-[#F6F1EE] hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800"
                }`}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                    {step.label[lang]}
                  </span>
                  <span className="rounded-full bg-white px-2 py-1 font-sans text-[0.65rem] font-black uppercase tracking-[0.08em] text-[#7D746D] dark:bg-gray-900">
                    {completed
                      ? lang === "zh"
                        ? "完成"
                        : "Done"
                      : step.required}
                  </span>
                </span>
                <span className="mt-1 block font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                  {step.description[lang]}
                </span>
              </button>
            );
          })}
        </div>
      </Panel>

      {activePhase === "plan" && (
        <PlanPanels
          project={project}
          lang={lang}
          onProjectChange={updateProject}
          onSettingsChange={onSettingsChange}
          addReference={addReference}
          updateReference={updateReference}
          removeReference={removeReference}
        />
      )}

      {activePhase === "write" && (
        <WritePanels
          project={project}
          activeChapter={activeChapter}
          lang={lang}
          onProjectChange={updateProject}
          onBibleChange={onBibleChange}
          onWriterMemoryChange={onWriterMemoryChange}
        />
      )}

      {activePhase === "review" && (
        <ReviewPanels
          project={project}
          lang={lang}
          runningActionId={runningActionId}
          onRunWorkflowAction={onRunWorkflowAction}
          updateReviewIssue={updateReviewIssue}
        />
      )}

      {activePhase === "publish" && (
        <PublishPanels
          project={project}
          lang={lang}
          readableUnits={readableUnits}
          onProjectChange={updateProject}
          onRunWorkflowAction={onRunWorkflowAction}
          runningActionId={runningActionId}
          onExportBook={onExportBook}
          onPublishBook={onPublishBook}
          onCreateSnapshot={onCreateSnapshot}
          onRestoreSnapshot={onRestoreSnapshot}
        />
      )}
    </aside>
  );
}

function PlanPanels({
  project,
  lang,
  onProjectChange,
  onSettingsChange,
  addReference,
  updateReference,
  removeReference,
}: {
  project: BookProject;
  lang: "zh" | "en";
  onProjectChange: (patch: Partial<BookProject>) => void;
  onSettingsChange: (settings: WorkspaceGenerationSettings) => void;
  addReference: () => void;
  updateReference: (
    referenceId: string,
    patch: Partial<BookProject["references"][number]>
  ) => void;
  removeReference: (referenceId: string) => void;
}) {
  return (
    <div className="space-y-4">
      <Panel title={lang === "zh" ? "想法与定位" : "Idea & Positioning"}>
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
        <Field
          label={lang === "zh" ? "目标读者" : "Audience"}
          value={project.targetReader ?? ""}
          onChange={(targetReader) => onProjectChange({ targetReader })}
        />
        <TextArea
          label={lang === "zh" ? "写作目标" : "Writing Goal"}
          value={project.writingGoal ?? ""}
          onChange={(writingGoal) => onProjectChange({ writingGoal })}
        />
        <TextArea
          label={lang === "zh" ? "语气" : "Tone"}
          value={project.styleGuide.tone}
          onChange={(tone) =>
            onProjectChange({
              styleGuide: {
                ...project.styleGuide,
                tone,
                updatedAt: new Date().toISOString(),
              },
              generationSettings: {
                ...project.generationSettings,
                tone,
              },
            })
          }
        />
      </Panel>

      <Panel title={lang === "zh" ? "结构与大纲" : "Structure & Outline"}>
        <TextArea
          label={lang === "zh" ? "核心前提" : "Premise"}
          value={project.storyBible.premise}
          onChange={(premise) =>
            onProjectChange({
              storyBible: { ...project.storyBible, premise },
            })
          }
        />
        <TextArea
          label={lang === "zh" ? "结构" : "Structure"}
          value={project.storyBible.structure}
          onChange={(structure) =>
            onProjectChange({
              storyBible: { ...project.storyBible, structure },
            })
          }
        />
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
        title={lang === "zh" ? "研究与参考素材" : "Research & References"}
        actionLabel={lang === "zh" ? "新增参考素材" : "Add reference"}
        onAction={addReference}
      >
        {project.references.map((reference) => (
          <div
            key={reference.id}
            className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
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
              ? "还没有参考素材。需要事实支撑的写作会在这里逐步整理来源。"
              : "No references yet. Factual writing can collect sources here."}
          </EmptyState>
        )}
      </Panel>
    </div>
  );
}

function WritePanels({
  project,
  activeChapter,
  lang,
  onProjectChange,
  onBibleChange,
  onWriterMemoryChange,
}: {
  project: BookProject;
  activeChapter: BookChapterDraft | null;
  lang: "zh" | "en";
  onProjectChange: (patch: Partial<BookProject>) => void;
  onBibleChange: (storyBible: StoryBible) => void;
  onWriterMemoryChange: (writerMemory: WriterMemory) => void;
}) {
  const updateActiveChapter = (patch: Partial<BookChapterDraft>) => {
    if (!activeChapter) {
      return;
    }
    onProjectChange({
      chapters: project.chapters.map((chapter) =>
        chapter.id === activeChapter.id
          ? { ...chapter, ...patch, updatedAt: new Date().toISOString() }
          : chapter
      ),
    });
  };

  return (
    <div className="space-y-4">
      <Panel title={lang === "zh" ? "当前章节" : "Active Chapter"}>
        {activeChapter ? (
          <>
            <Metric
              label={lang === "zh" ? "章节健康" : "Chapter Health"}
              value={activeChapter.content.trim() ? 78 : 28}
            />
            <TextArea
              label={lang === "zh" ? "章节摘要" : "Chapter Summary"}
              value={activeChapter.summary}
              onChange={(summary) => updateActiveChapter({ summary })}
            />
            <SelectField
              label={lang === "zh" ? "状态" : "Status"}
              value={activeChapter.status}
              onChange={(status) =>
                updateActiveChapter({
                  status: status as BookChapterDraft["status"],
                })
              }
              options={[
                { value: "outline", label: lang === "zh" ? "计划中" : "Planned" },
                { value: "draft", label: lang === "zh" ? "起草中" : "Drafting" },
                { value: "revising", label: lang === "zh" ? "检查中" : "Reviewing" },
                { value: "complete", label: lang === "zh" ? "完成" : "Final" },
              ]}
            />
          </>
        ) : (
          <EmptyState>
            {lang === "zh" ? "还没有选中章节。" : "No chapter selected."}
          </EmptyState>
        )}
      </Panel>

      <Panel title="Story Bible">
        <TextArea
          label={lang === "zh" ? "世界笔记" : "World Notes"}
          value={project.storyBible.worldNotes}
          onChange={(worldNotes) =>
            onBibleChange({ ...project.storyBible, worldNotes })
          }
        />
        <TextArea
          label={lang === "zh" ? "时间线" : "Timeline"}
          value={project.storyBible.timeline}
          onChange={(timeline) => onBibleChange({ ...project.storyBible, timeline })}
        />
      </Panel>

      <Panel title={lang === "zh" ? "作者记忆" : "Writer Memory"}>
        <TextArea
          label={lang === "zh" ? "作者声音记忆" : "Author Voice Memory"}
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
          label={lang === "zh" ? "连续性记忆" : "Continuity Memory"}
          value={project.writerMemory.continuityNotes}
          onChange={(continuityNotes) =>
            onWriterMemoryChange({
              ...project.writerMemory,
              continuityNotes,
              updatedAt: new Date().toISOString(),
            })
          }
        />
        <TextArea
          label={lang === "zh" ? "长期偏好" : "Durable Preferences"}
          value={project.writerMemory.stylePreferences}
          onChange={(stylePreferences) =>
            onWriterMemoryChange({
              ...project.writerMemory,
              stylePreferences,
              updatedAt: new Date().toISOString(),
            })
          }
        />
      </Panel>

      <Panel title={lang === "zh" ? "资产建议" : "Assets"}>
        <div className="grid grid-cols-2 gap-2">
          <Metric label={lang === "zh" ? "角色" : "Characters"} value={project.characters.length} />
          <Metric label={lang === "zh" ? "设定" : "Lore"} value={project.lore.length} />
        </div>
        {project.workflowState.suggestions.length > 0 ? (
          <div className="space-y-2">
            {project.workflowState.suggestions.slice(0, 3).map((suggestion) => (
              <div
                key={suggestion.id}
                className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
              >
                <div className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                  {suggestion.title}
                </div>
                <p className="mt-1 whitespace-pre-line font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                  {suggestion.body}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState>
            {lang === "zh"
              ? "运行“建议资产”后，角色、设定和参考素材会出现在这里。"
              : "Run Suggest Assets to surface characters, lore, and references here."}
          </EmptyState>
        )}
      </Panel>
    </div>
  );
}

function ReviewPanels({
  project,
  lang,
  runningActionId,
  onRunWorkflowAction,
  updateReviewIssue,
}: {
  project: BookProject;
  lang: "zh" | "en";
  runningActionId?: WorkspaceWorkflowActionId | null;
  onRunWorkflowAction: (actionId: WorkspaceWorkflowActionId) => void;
  updateReviewIssue: (
    reportId: string,
    issueId: string,
    status: WorkspaceReviewIssueStatus
  ) => void;
}) {
  const reviewActions: Array<{
    actionId: WorkspaceWorkflowActionId;
    label: string;
  }> = [
    {
      actionId: "run-structural-review",
      label: WORKSPACE_QUALITY_PASS_LABELS.structure[lang],
    },
    {
      actionId: "run-style-review",
      label: WORKSPACE_QUALITY_PASS_LABELS.style[lang],
    },
    {
      actionId: "run-fact-review",
      label: WORKSPACE_QUALITY_PASS_LABELS.fact[lang],
    },
    {
      actionId: "run-proofreading",
      label: WORKSPACE_QUALITY_PASS_LABELS.proofreading[lang],
    },
  ];

  return (
    <div className="space-y-4">
      <Panel title={lang === "zh" ? "检查动作" : "Review Actions"}>
        <div className="grid gap-2">
          {reviewActions.map((action) => (
            <ActionButton
              key={action.actionId}
              actionId={action.actionId}
              label={action.label}
              description={
                lang === "zh"
                  ? "生成可处理报告，不会自动覆盖正文。"
                  : "Generate an actionable report without replacing prose."
              }
              running={runningActionId === action.actionId}
              disabled={Boolean(runningActionId)}
              onClick={() => onRunWorkflowAction(action.actionId)}
            />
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
                  <div className="font-sans text-xs font-black uppercase tracking-[0.08em] text-[#E89B00]">
                    {issue.severity}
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
                      onClick={() => updateReviewIssue(report.id, issue.id, "applied")}
                    />
                    <IssueButton
                      label={lang === "zh" ? "忽略" : "Ignore"}
                      onClick={() => updateReviewIssue(report.id, issue.id, "ignored")}
                    />
                    <IssueButton
                      label={lang === "zh" ? "重新打开" : "Reopen"}
                      onClick={() => updateReviewIssue(report.id, issue.id, "open")}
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
  );
}

function PublishPanels({
  project,
  lang,
  readableUnits,
  onProjectChange,
  onRunWorkflowAction,
  runningActionId,
  onExportBook,
  onPublishBook,
  onCreateSnapshot,
  onRestoreSnapshot,
}: {
  project: BookProject;
  lang: "zh" | "en";
  readableUnits: number;
  onProjectChange: (patch: Partial<BookProject>) => void;
  onRunWorkflowAction: (actionId: WorkspaceWorkflowActionId) => void;
  runningActionId?: WorkspaceWorkflowActionId | null;
  onExportBook: () => void;
  onPublishBook: () => void;
  onCreateSnapshot: () => void;
  onRestoreSnapshot: (snapshotId: string) => void;
}) {
  const updatePublishing = (patch: Partial<BookProject["publishingMetadata"]>) =>
    onProjectChange({
      status: "publishing",
      publishingMetadata: {
        ...project.publishingMetadata,
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    });

  return (
    <div className="space-y-4">
      <Panel title={lang === "zh" ? "出版包" : "Publishing Package"}>
        <ActionButton
          actionId="generate-publishing-package"
          label={lang === "zh" ? "生成出版包" : "Generate Package"}
          description={
            lang === "zh"
              ? "生成副标题、描述、引言、作者说明和封底文案。"
              : "Generate subtitle, description, introduction, author note, and back cover copy."
          }
          primary
          running={runningActionId === "generate-publishing-package"}
          disabled={Boolean(runningActionId)}
          onClick={() => onRunWorkflowAction("generate-publishing-package")}
        />
        <Field
          label={lang === "zh" ? "副标题建议" : "Subtitle Suggestion"}
          value={project.publishingMetadata.subtitleSuggestion ?? ""}
          onChange={(subtitleSuggestion) => updatePublishing({ subtitleSuggestion })}
        />
        <TextArea
          label={lang === "zh" ? "图书描述" : "Book Description"}
          value={project.publishingMetadata.description}
          onChange={(description) => updatePublishing({ description })}
        />
        <TextArea
          label={lang === "zh" ? "引言" : "Introduction"}
          value={project.publishingMetadata.introduction}
          onChange={(introduction) => updatePublishing({ introduction })}
        />
        <TextArea
          label={lang === "zh" ? "作者说明" : "Author Note"}
          value={project.publishingMetadata.authorNote ?? ""}
          onChange={(authorNote) => updatePublishing({ authorNote })}
        />
        <TextArea
          label={lang === "zh" ? "封底文案" : "Back Cover Copy"}
          value={project.publishingMetadata.backCoverText}
          onChange={(backCoverText) => updatePublishing({ backCoverText })}
        />
      </Panel>

      <Panel title={lang === "zh" ? "导出与发布" : "Export & Publish"}>
        <div className="grid grid-cols-2 gap-2">
          <Metric label={lang === "zh" ? "可读单位" : "Readable Units"} value={readableUnits} />
          <Metric label={lang === "zh" ? "报告" : "Reports"} value={project.reviewReports.length} />
        </div>
        <SelectField
          label={lang === "zh" ? "导出格式" : "Export Format"}
          value={project.publishingMetadata.exportFormat}
          onChange={(exportFormat) =>
            updatePublishing({
              exportFormat:
                exportFormat as BookProject["publishingMetadata"]["exportFormat"],
            })
          }
          options={[
            { value: "markdown", label: "Markdown" },
            { value: "epub", label: "EPUB" },
            { value: "pdf", label: "PDF" },
          ]}
        />
        <div className="grid gap-2">
          <button
            type="button"
            onClick={onExportBook}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          >
            <DownloadSimple size={16} weight="bold" />
            {lang === "zh" ? "导出图书" : "Export Book"}
          </button>
          <button
            type="button"
            onClick={onPublishBook}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00]"
          >
            <ShareNetwork size={16} weight="bold" />
            {lang === "zh" ? "发布到 GitHub" : "Publish to GitHub"}
          </button>
        </div>
      </Panel>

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
            <EmptyState>
              {lang === "zh" ? "还没有快照。" : "No snapshots yet."}
            </EmptyState>
          )}
        </div>
      </Panel>
    </div>
  );
}

function ActionButton({
  actionId,
  label,
  description,
  primary,
  running,
  disabled,
  onClick,
}: {
  actionId: WorkspaceWorkflowActionId;
  label: string;
  description: string;
  primary?: boolean;
  running?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-action-id={actionId}
      className={`rounded-2xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        primary
          ? "border-[#FBB929] bg-[#FFF5D6] shadow-[0_10px_22px_rgba(232,155,0,0.16)]"
          : "border-[#E8DED8] bg-[#F6F1EE] hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800"
      }`}
    >
      <span className="flex items-center gap-2 font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
        <Sparkle size={16} weight="bold" />
        {running ? `${label}...` : label}
      </span>
      <span className="mt-1 block font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
        {description}
      </span>
    </button>
  );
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
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
        danger
          ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
          : "border-[#E8DED8] bg-white text-[#2F2B28] hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
      }`}
    >
      {children}
    </button>
  );
}

function IssueButton({ label, onClick }: { label: string; onClick: () => void }) {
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
      <span className="font-sans text-xs font-black text-[#2F2B28] dark:text-gray-100">
        {label}
      </span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-3 py-2 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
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
      <span className="font-sans text-xs font-black text-[#2F2B28] dark:text-gray-100">
        {label}
      </span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-24 w-full resize-none rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-3 py-2 font-sans text-sm leading-6 text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="font-sans text-xs font-black text-[#2F2B28] dark:text-gray-100">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="gb-select mt-1 w-full rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-3 py-2 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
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
