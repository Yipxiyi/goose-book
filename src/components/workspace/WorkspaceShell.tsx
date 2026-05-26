"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { v4 as uuid } from "uuid";
import {
  ArrowSquareOut,
  DownloadSimple,
  DotsThree,
  FloppyDisk,
  List,
  PencilSimpleLine,
  ShareNetwork,
  Sparkle,
} from "@phosphor-icons/react";
import { AgentControlPanel } from "./AgentControlPanel";
import { ChapterListPanel } from "./ChapterListPanel";
import { WritingCanvas } from "./WritingCanvas";
import { GitHubPublishWizard } from "@/components/publishing/GitHubPublishWizard";
import { LineagePanel } from "@/components/remix/LineagePanel";
import { BottomSheet } from "@/components/shared/BottomSheet";
import {
  STORY_COVER_ICON_COMPONENTS,
} from "@/components/story/StoryCover";
import { StoryCoverIconPicker } from "@/components/story/StoryCoverIconPicker";
import {
  executeWorkspaceAutomation,
  ExportService,
  generateStoryCover,
  markWorkflowStepComplete,
  mergeWorkspaceAutomationResult,
  normalizeWorkspaceWorkflowState,
  LLMService,
} from "@/lib/services";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import {
  createWorkspaceVersionSnapshot,
  createStoryFromBookProject,
  deleteBookChapter,
  duplicateBookChapter,
  moveBookChapter,
  normalizeBookProject,
  restoreWorkspaceVersionSnapshot,
  syncOutlineWithChapters,
  touchBookProject,
  WRITING_PIPELINE_STAGES,
} from "@/lib/services/writingPipeline";
import type {
  BookChapterDraft,
  BookProject,
  LLMConfig,
  StoryCoverIcon,
  WorkspaceWorkflowActionId,
} from "@/types";

interface WorkspaceShellProps {
  project: BookProject;
  lang: "zh" | "en";
  onSave: (project: BookProject) => Promise<void>;
}

type ProjectUpdater = (project: BookProject) => BookProject;

export function WorkspaceShell({ project, lang, onSave }: WorkspaceShellProps) {
  const initialProject = normalizeBookProject(project);
  const llmConfig = usePreferencesStore((state) => state.llmConfig);
  const profile = usePreferencesStore((state) => state.preferences.profile);
  const [draftProject, setDraftProject] = useState(initialProject);
  const [publishOpen, setPublishOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<
    "ai" | "chapters" | "more" | "workflow" | null
  >(null);
  const [focusMode, setFocusMode] = useState(false);
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
  const [isWorkspaceMoreOpen, setIsWorkspaceMoreOpen] = useState(false);
  const [detailsTitle, setDetailsTitle] = useState(initialProject.title);
  const [detailsSubtitle, setDetailsSubtitle] = useState(
    initialProject.subtitle ?? ""
  );
  const [detailsTopic, setDetailsTopic] = useState(initialProject.topic);
  const fallbackCover = generateStoryCover(createStoryFromBookProject(initialProject));
  const [detailsColorA, setDetailsColorA] = useState(
    initialProject.cover?.palette[0] ?? fallbackCover.palette[0] ?? "#FBB929"
  );
  const [detailsColorB, setDetailsColorB] = useState(
    initialProject.cover?.palette[1] ?? fallbackCover.palette[1] ?? "#6BAA75"
  );
  const [detailsIcon, setDetailsIcon] = useState<StoryCoverIcon>(
    initialProject.cover?.icon ?? fallbackCover.icon
  );
  const [publishedShare, setPublishedShare] = useState<{
    shareUrl: string;
    title: string;
  } | null>(null);
  const [exportStatus, setExportStatus] = useState("");
  const [runningActionId, setRunningActionId] =
    useState<WorkspaceWorkflowActionId | null>(null);
  const [skillMessage, setSkillMessage] = useState("");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">(
    "saved"
  );
  const draftProjectRef = useRef(initialProject);
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const current = draftProjectRef.current;
    if (project.id !== current.id || project.updatedAt > current.updatedAt) {
      const normalizedProject = normalizeBookProject(project);
      draftProjectRef.current = normalizedProject;
      setDraftProject(normalizedProject);
      setSaveStatus("saved");
    }
  }, [project]);

  const queueLocalSave = useCallback(
    (nextProject: BookProject) => {
      setSaveStatus("saving");
      saveChainRef.current = saveChainRef.current
        .catch(() => undefined)
        .then(() => onSave(nextProject))
        .then(() => {
          if (draftProjectRef.current.updatedAt === nextProject.updatedAt) {
            setSaveStatus("saved");
          }
        })
        .catch(() => setSaveStatus("error"));
    },
    [onSave]
  );

  const persistProject = queueLocalSave;
  const scheduleSave = queueLocalSave;

  const updateProject = (updater: ProjectUpdater) => {
    setDraftProject((current) => {
      const nextProject = normalizeBookProject(
        syncOutlineWithChapters(touchBookProject(updater(current)))
      );
      draftProjectRef.current = nextProject;
      scheduleSave(nextProject);
      return nextProject;
    });
  };

  const activeChapter =
    draftProject.chapters.find(
      (chapter) => chapter.id === draftProject.activeChapterId
    ) ??
    draftProject.chapters[0] ??
    null;
  const publishStory = createStoryFromBookProject(draftProject);
  const PreviewIcon =
    STORY_COVER_ICON_COMPONENTS[detailsIcon] ?? STORY_COVER_ICON_COMPONENTS.book;

  const handleAddChapter = () => {
    updateProject((current) => {
      const now = new Date().toISOString();
      const chapter: BookChapterDraft = {
        id: uuid(),
        title:
          lang === "zh"
            ? `第 ${current.chapters.length + 1} 章`
            : `Chapter ${current.chapters.length + 1}`,
        order: current.chapters.length + 1,
        status: "outline",
        stage: "chapter-outline",
        summary: "",
        content: "",
        updatedAt: now,
      };

      return syncOutlineWithChapters({
        ...current,
        chapters: [...current.chapters, chapter],
        activeChapterId: chapter.id,
      });
    });
  };

  const handleChapterChange = (chapter: BookChapterDraft) => {
    updateProject((current) => {
      return syncOutlineWithChapters({
        ...current,
        activeChapterId: chapter.id,
        chapters: current.chapters.map((item) =>
          item.id === chapter.id ? chapter : item
        ),
      });
    });
  };

  const handleDuplicateChapter = (chapterId: string) => {
    updateProject((current) => duplicateBookChapter(current, chapterId, lang));
  };

  const handleMoveChapter = (chapterId: string, direction: "up" | "down") => {
    updateProject((current) => moveBookChapter(current, chapterId, direction));
  };

  const handleDeleteChapter = (chapterId: string) => {
    updateProject((current) => deleteBookChapter(current, chapterId, lang));
  };

  const handleCreateSnapshot = () => {
    updateProject((current) => {
      const snapshot = createWorkspaceVersionSnapshot(
        current,
        lang === "zh"
          ? `快照 ${current.versionHistory.length + 1}`
          : `Snapshot ${current.versionHistory.length + 1}`
      );

      return {
        ...current,
        versionHistory: [snapshot, ...current.versionHistory].slice(0, 12),
      };
    });
  };

  const handleOpenDetails = () => {
    const cover = draftProjectRef.current.cover ?? generateStoryCover(publishStory);
    setDetailsTitle(draftProjectRef.current.title);
    setDetailsSubtitle(draftProjectRef.current.subtitle ?? "");
    setDetailsTopic(draftProjectRef.current.topic);
    setDetailsColorA(cover.palette[0] ?? "#FBB929");
    setDetailsColorB(cover.palette[1] ?? "#6BAA75");
    setDetailsIcon(cover.icon);
    setIsDetailsOpen(true);
  };

  const handleSaveDetails = () => {
    if (!detailsTitle.trim()) {
      return;
    }

    const baseCover =
      draftProjectRef.current.cover ??
      generateStoryCover(createStoryFromBookProject(draftProjectRef.current));
    updateProject((current) => ({
      ...current,
      title: detailsTitle.trim(),
      subtitle: detailsSubtitle.trim() || undefined,
      topic: detailsTopic.trim(),
      cover: {
        ...baseCover,
        palette: [detailsColorA, detailsColorB],
        icon: detailsIcon,
      },
    }));
    setIsDetailsOpen(false);
  };

  const handleRestoreSnapshot = (snapshotId: string) => {
    updateProject((current) => {
      const snapshot = current.versionHistory.find((item) => item.id === snapshotId);
      return snapshot
        ? syncOutlineWithChapters(restoreWorkspaceVersionSnapshot(current, snapshot))
        : current;
    });
  };

  const handleExportBook = async () => {
    const service = new ExportService();
    const story = createStoryFromBookProject(draftProjectRef.current);
    const format = draftProjectRef.current.publishingMetadata.exportFormat;
    const filename = sanitizeWorkspaceFilename(draftProjectRef.current.title);
    const config = {
      format,
      includeCuriosityLinks: false,
      includeMetadata: true,
      currentLayerOnly: true,
      printFriendly: true,
    };

    setExportStatus(lang === "zh" ? "正在导出..." : "Exporting...");
    try {
      if (format === "markdown") {
        const markdown = await service.exportToMarkdown(story, config);
        service.downloadFile(
          new Blob([markdown], { type: "text/markdown;charset=utf-8" }),
          `${filename}.md`
        );
      } else if (format === "pdf") {
        const blob = await service.exportToPdf(story, config);
        service.downloadFile(blob, `${filename}.pdf`);
      } else {
        const blob = await service.exportToEpub(story, config);
        service.downloadFile(blob, `${filename}.epub`);
      }
      setExportStatus(lang === "zh" ? "导出完成" : "Export ready");
      return true;
    } catch {
      setExportStatus(lang === "zh" ? "导出失败，请重试" : "Export failed. Try again.");
      return false;
    }
  };

  const handleExportWorkflowBook = async () => {
    const exported = await handleExportBook();
    if (!exported) {
      return;
    }

    updateProject((current) => {
      const completedState = markWorkflowStepComplete(
        normalizeWorkspaceWorkflowState(current.workflowState, current),
        "export"
      );
      const now = new Date().toISOString();

      return {
        ...current,
        status: "publishing",
        workflowState: {
          ...completedState,
          currentStepId: "goosehub-publish",
          currentPhase: "publish",
          lastRun: {
            id: uuid(),
            actionId: "export-book",
            title: lang === "zh" ? "导出图书" : "Export Book",
            summary:
              lang === "zh"
                ? "图书已按当前格式导出。"
                : "The book was exported with the selected format.",
            createdAt: now,
          },
          updatedAt: now,
        },
      };
    });
  };

  const handleRunWorkflowAction = async (actionId: WorkspaceWorkflowActionId) => {
    if (actionId === "export-book") {
      await handleExportWorkflowBook();
      return;
    }
    if (actionId === "publish-goosehub") {
      setPublishOpen(true);
      return;
    }

    if (!hasUsableLLMConfig(llmConfig)) {
      setSkillMessage(
        lang === "zh"
          ? "请先在设置里配置并启用 API Profile。"
          : "Set up and activate an API profile in Settings first."
      );
      return;
    }

    setRunningActionId(actionId);
    setSkillMessage(lang === "zh" ? "Goose 正在处理..." : "Goose is working...");
    try {
      const result = await executeWorkspaceAutomation({
        project: draftProjectRef.current,
        actionId,
        activeChapterId: draftProjectRef.current.activeChapterId,
        lang,
        llm: new LLMService(llmConfig),
      });

      const mergedProject = mergeWorkspaceAutomationResult(
        draftProjectRef.current,
        result
      );
      draftProjectRef.current = mergedProject;
      setDraftProject(mergedProject);
      scheduleSave(mergedProject);
      setSkillMessage(
        `${result.message} · ${result.usage.inputTokens}/${result.usage.outputTokens} tokens`
      );
    } catch (error) {
      setSkillMessage(
        error instanceof Error
          ? error.message
          : lang === "zh"
          ? "技能执行失败，请稍后重试。"
          : "Skill failed. Try again."
      );
    } finally {
      setRunningActionId(null);
    }
  };

  return (
    <main className="mx-auto max-w-[1680px] px-4 py-6 sm:px-6 lg:px-8">
      {!focusMode && (
      <header className="mb-6 rounded-[1.5rem] border border-[#E8DED8] bg-white p-4 shadow-[0_12px_28px_rgba(47,43,40,0.06)] dark:border-gray-800 dark:bg-gray-900 sm:rounded-[2rem] sm:p-5 sm:shadow-[0_18px_48px_rgba(47,43,40,0.08)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
              {lang === "zh" ? "Goose Workspace" : "Goose Workspace"}
            </div>
            <input
              value={draftProject.title}
              onChange={(event) =>
                updateProject((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              className="mt-2 w-full bg-transparent font-sans text-2xl font-black leading-tight text-[#2F2B28] outline-none dark:text-gray-100 sm:text-4xl"
            />
            <p className="mt-2 hidden max-w-3xl font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300 sm:block">
              {lang === "zh"
                ? "这是图书级写作空间。先搭建结构、Story Bible 和作者声音，再逐章推进正文。"
                : "This is the book-level writing space. Shape the structure, Story Bible, and author voice before drafting chapter by chapter."}
            </p>
            <div className="mt-2 flex flex-wrap gap-2 font-sans text-xs font-black text-[#7D746D] dark:text-gray-400 sm:hidden">
              <span>{activeChapter?.title ?? (lang === "zh" ? "无章节" : "No chapter")}</span>
              <span>·</span>
              <span>
                {saveStatus === "saving"
                  ? lang === "zh"
                    ? "保存中"
                    : "Saving"
                  : saveStatus === "error"
                  ? lang === "zh"
                    ? "保存失败"
                    : "Save failed"
                  : lang === "zh"
                  ? "已保存"
                  : "Saved"}
              </span>
            </div>
          </div>
          <div className="hidden flex-wrap items-center justify-end gap-2 sm:flex">
            <div className="rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-4 py-2 font-sans text-sm font-black text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
              {saveStatus === "saving"
                ? lang === "zh"
                  ? "保存中"
                  : "Saving"
                : saveStatus === "error"
                ? lang === "zh"
                  ? "保存失败"
                  : "Save failed"
                : lang === "zh"
                ? "已保存"
                : "Saved"}
            </div>
            <button
              type="button"
              onClick={() => setFocusMode(true)}
              className="inline-flex items-center gap-2 rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            >
              <PencilSimpleLine size={17} weight="bold" />
              {lang === "zh" ? "专注写作" : "Focus"}
            </button>
            <button
              type="button"
              onClick={() => setPublishOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00]"
            >
              <ShareNetwork size={17} weight="bold" />
              {lang === "zh" ? "发布" : "Publish"}
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsWorkspaceMoreOpen((value) => !value)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DED8] bg-[#F6F1EE] text-[#7D746D] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                aria-label={lang === "zh" ? "更多工作区操作" : "More workspace actions"}
              >
                <DotsThree size={22} weight="bold" />
              </button>
              {isWorkspaceMoreOpen && (
                <div className="absolute right-0 top-full z-30 mt-2 w-56 rounded-[1.2rem] border border-[#E8DED8] bg-white p-2 font-sans text-sm font-bold shadow-[0_18px_44px_rgba(47,43,40,0.14)] dark:border-gray-700 dark:bg-gray-900">
                  <button
                    type="button"
                    onClick={() => {
                      persistProject(draftProjectRef.current);
                      setIsWorkspaceMoreOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-[#2F2B28] hover:bg-[#FFF5D6] dark:text-gray-100 dark:hover:bg-gray-800"
                  >
                    <FloppyDisk size={17} weight="bold" />
                    {lang === "zh" ? "手动保存" : "Save now"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleOpenDetails();
                      setIsWorkspaceMoreOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-[#2F2B28] hover:bg-[#FFF5D6] dark:text-gray-100 dark:hover:bg-gray-800"
                  >
                    <PencilSimpleLine size={17} weight="bold" />
                    {lang === "zh" ? "图书信息" : "Book Details"}
                  </button>
                  {draftProject.sourceStoryId && (
                    <Link
                      href={`/reader?id=${draftProject.sourceStoryId}`}
                      className="flex items-center gap-2 rounded-2xl px-3 py-2 text-[#2F2B28] hover:bg-[#FFF5D6] dark:text-gray-100 dark:hover:bg-gray-800"
                    >
                      <ArrowSquareOut size={17} weight="bold" />
                      {lang === "zh" ? "打开阅读器" : "Open Reader"}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      void handleExportBook();
                      setIsWorkspaceMoreOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-[#2F2B28] hover:bg-[#FFF5D6] dark:text-gray-100 dark:hover:bg-gray-800"
                    title={exportStatus || undefined}
                  >
                    <DownloadSimple size={17} weight="bold" />
                    {lang === "zh" ? "导出图书" : "Export Book"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        {publishedShare && (
          <a
            href={publishedShare.shareUrl}
            className="mt-4 inline-flex rounded-full bg-[#FFF5D6] px-4 py-2 font-sans text-sm font-black text-[#2F2B28]"
          >
            {lang === "zh" ? "打开 GitHub 仓库" : "Open GitHub repository"}:{" "}
            {publishedShare.title}
          </a>
        )}
      </header>
      )}

      {draftProject.remixAttribution && (
        <div className="mb-6">
          <LineagePanel item={draftProject} />
        </div>
      )}

      <div
        className={`grid gap-6 ${
          focusMode ? "xl:grid-cols-[minmax(0,1fr)]" : "xl:grid-cols-[20rem_minmax(0,1fr)_20rem]"
        }`}
      >
        {!focusMode && (
          <div className="hidden xl:block">
            <ChapterListPanel
              chapters={draftProject.chapters}
              activeChapterId={activeChapter?.id}
              lang={lang}
              onSelect={(chapterId) =>
                updateProject((current) => ({
                  ...current,
                  activeChapterId: chapterId,
                }))
              }
              onAddChapter={handleAddChapter}
              onDuplicateChapter={handleDuplicateChapter}
              onMoveChapter={handleMoveChapter}
              onDeleteChapter={handleDeleteChapter}
            />
          </div>
        )}
        <WritingCanvas
          chapter={activeChapter}
          lang={lang}
          isGenerating={runningActionId === "draft-chapter"}
          onChange={handleChapterChange}
          onGenerate={() => void handleRunWorkflowAction("draft-chapter")}
        />
        {!focusMode && (
        <div className="hidden space-y-4 xl:sticky xl:top-24 xl:block xl:self-start">
          <WorkspacePipelineOverview
            activeStage={activeChapter?.stage}
            lang={lang}
          />
          <section className="rounded-[1.5rem] border border-[#E8DED8] bg-white p-4 shadow-[0_14px_32px_rgba(47,43,40,0.05)] dark:border-gray-800 dark:bg-gray-900">
            <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
              {lang === "zh" ? "AI 写作助手" : "AI Writing Assistant"}
            </div>
            <h2 className="mt-1 font-sans text-lg font-black text-[#2F2B28] dark:text-gray-100">
              {lang === "zh" ? "Writing Actions" : "Writing Actions"}
            </h2>
            <div className="mt-4 grid gap-2">
              <button
                type="button"
                onClick={() => void handleRunWorkflowAction("draft-chapter")}
                disabled={Boolean(runningActionId)}
                className="gb-button-primary w-full justify-center"
              >
                <Sparkle size={17} weight="fill" />
                {runningActionId === "draft-chapter"
                  ? lang === "zh"
                    ? "正在续写"
                    : "Writing"
                  : lang === "zh"
                  ? "继续写作"
                  : "Continue Writing"}
              </button>
              <button
                type="button"
                onClick={() => setIsAiPanelOpen((value) => !value)}
                className="gb-button-secondary w-full justify-center"
              >
                {isAiPanelOpen
                  ? lang === "zh"
                    ? "收起完整面板"
                    : "Hide full panel"
                  : lang === "zh"
                  ? "打开完整面板"
                  : "Open full panel"}
              </button>
            </div>
            {skillMessage && (
              <p className="mt-3 font-sans text-xs font-bold leading-5 text-[#7D746D] dark:text-gray-400">
                {skillMessage}
              </p>
            )}
          </section>
          {isAiPanelOpen && (
            <AgentControlPanel
              project={draftProject}
              activeChapter={activeChapter}
              lang={lang}
              onSettingsChange={(generationSettings) =>
                updateProject((current) => ({
                  ...current,
                  genre: generationSettings.genre,
                  generationSettings,
                }))
              }
              onBibleChange={(storyBible) =>
                updateProject((current) => ({
                  ...current,
                  storyBible,
                }))
              }
              onWriterMemoryChange={(writerMemory) =>
                updateProject((current) => ({
                  ...current,
                  writerMemory,
                }))
              }
              onProjectChange={(nextProject) => updateProject(() => nextProject)}
              onCreateSnapshot={handleCreateSnapshot}
              onRestoreSnapshot={handleRestoreSnapshot}
              onRunWorkflowAction={handleRunWorkflowAction}
              onExportBook={() => void handleExportWorkflowBook()}
              onPublishBook={() => setPublishOpen(true)}
              runningActionId={runningActionId}
              skillMessage={skillMessage}
            />
          )}
        </div>
        )}
      </div>
      <div className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 grid grid-cols-4 gap-1 rounded-[1.45rem] border border-[#E8DED8] bg-white/94 p-1.5 shadow-[0_16px_34px_rgba(47,43,40,0.16)] backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/94 xl:hidden">
        {[
          {
            key: "chapters" as const,
            label: lang === "zh" ? "章节" : "Chapters",
            icon: List,
          },
          {
            key: "ai" as const,
            label: "AI",
            icon: Sparkle,
          },
          {
            key: "workflow" as const,
            label: lang === "zh" ? "流程" : "Flow",
            icon: PencilSimpleLine,
          },
          {
            key: "more" as const,
            label: lang === "zh" ? "更多" : "More",
            icon: DotsThree,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <button
              type="button"
              key={item.key}
              onClick={() => setMobileSheet(item.key)}
              className="gb-focus-ring flex min-h-[3.25rem] flex-col items-center justify-center gap-1 rounded-2xl font-sans text-[0.68rem] font-black text-[#7D746D] transition-colors hover:bg-[#FFF5D6] hover:text-[#2F2B28] dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-gray-100"
            >
              <Icon size={19} weight="bold" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
      <BottomSheet
        open={mobileSheet === "chapters"}
        title={lang === "zh" ? "章节" : "Chapters"}
        onClose={() => setMobileSheet(null)}
      >
        <ChapterListPanel
          chapters={draftProject.chapters}
          activeChapterId={activeChapter?.id}
          lang={lang}
          onSelect={(chapterId) => {
            updateProject((current) => ({
              ...current,
              activeChapterId: chapterId,
            }));
            setMobileSheet(null);
          }}
          onAddChapter={handleAddChapter}
          onDuplicateChapter={handleDuplicateChapter}
          onMoveChapter={handleMoveChapter}
          onDeleteChapter={handleDeleteChapter}
        />
      </BottomSheet>
      <BottomSheet
        open={mobileSheet === "workflow"}
        title={lang === "zh" ? "当前写作阶段" : "Current Writing Stage"}
        onClose={() => setMobileSheet(null)}
      >
        <WorkspacePipelineOverview
          activeStage={activeChapter?.stage}
          lang={lang}
        />
      </BottomSheet>
      <BottomSheet
        open={mobileSheet === "ai"}
        title={lang === "zh" ? "AI 写作助手" : "AI Writing Assistant"}
        description={lang === "zh" ? "移动端默认只暴露核心写作动作。" : "Mobile keeps the core writing actions close."}
        onClose={() => setMobileSheet(null)}
      >
        <AgentControlPanel
          project={draftProject}
          activeChapter={activeChapter}
          lang={lang}
          onSettingsChange={(generationSettings) =>
            updateProject((current) => ({
              ...current,
              genre: generationSettings.genre,
              generationSettings,
            }))
          }
          onBibleChange={(storyBible) =>
            updateProject((current) => ({
              ...current,
              storyBible,
            }))
          }
          onWriterMemoryChange={(writerMemory) =>
            updateProject((current) => ({
              ...current,
              writerMemory,
            }))
          }
          onProjectChange={(nextProject) => updateProject(() => nextProject)}
          onCreateSnapshot={handleCreateSnapshot}
          onRestoreSnapshot={handleRestoreSnapshot}
          onRunWorkflowAction={handleRunWorkflowAction}
          onExportBook={() => void handleExportWorkflowBook()}
          onPublishBook={() => setPublishOpen(true)}
          runningActionId={runningActionId}
          skillMessage={skillMessage}
        />
      </BottomSheet>
      <BottomSheet
        open={mobileSheet === "more"}
        title={lang === "zh" ? "更多" : "More"}
        onClose={() => setMobileSheet(null)}
      >
        <div className="grid gap-3">
          <button
            type="button"
            onClick={() => {
              persistProject(draftProjectRef.current);
              setMobileSheet(null);
            }}
            className="gb-button-primary w-full"
          >
            <FloppyDisk size={17} weight="bold" />
            {lang === "zh" ? "保存" : "Save"}
          </button>
          <button
            type="button"
            onClick={() => setFocusMode((value) => !value)}
            className="gb-button-secondary w-full"
          >
            {focusMode
              ? lang === "zh"
                ? "退出专注写作"
                : "Exit Focus"
              : lang === "zh"
              ? "专注写作"
              : "Focus Writing"}
          </button>
          <button
            type="button"
            onClick={handleOpenDetails}
            className="gb-button-secondary w-full"
          >
            <PencilSimpleLine size={17} weight="bold" />
            {lang === "zh" ? "图书信息" : "Book Details"}
          </button>
          <button
            type="button"
            onClick={() => void handleExportBook()}
            className="gb-button-secondary w-full"
          >
            <DownloadSimple size={17} weight="bold" />
            {lang === "zh" ? "导出图书" : "Export Book"}
          </button>
          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            className="gb-button-secondary w-full"
          >
            <ShareNetwork size={17} weight="bold" />
            {lang === "zh" ? "发布到 GitHub" : "Publish to GitHub"}
          </button>
          {draftProject.sourceStoryId && (
            <Link
              href={`/reader?id=${draftProject.sourceStoryId}`}
              className="gb-button-secondary w-full"
              onClick={() => setMobileSheet(null)}
            >
              <ArrowSquareOut size={17} weight="bold" />
              {lang === "zh" ? "打开阅读器" : "Open Reader"}
            </Link>
          )}
        </div>
      </BottomSheet>
      {isDetailsOpen && (
        <div className="fixed inset-0 z-50 flex min-h-[100dvh] items-center justify-center overflow-y-auto bg-[#2F2B28]/45 px-3 py-3 backdrop-blur-sm sm:px-4 sm:py-6">
          <div className="max-h-[calc(100dvh-1.5rem)] w-full max-w-[min(42rem,calc(100vw-1.5rem))] overflow-y-auto rounded-[2rem] border border-[#E8DED8] bg-white p-5 shadow-[0_28px_80px_rgba(47,43,40,0.22)] dark:border-gray-700 dark:bg-gray-900 sm:max-h-[calc(100dvh-3rem)] sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
                  {lang === "zh" ? "图书信息" : "Book Details"}
                </div>
                <h2 className="mt-2 font-sans text-2xl font-black text-[#2F2B28] dark:text-gray-100">
                  {lang === "zh" ? "封面与基础信息" : "Cover and book info"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsDetailsOpen(false)}
                className="rounded-full border border-[#E8DED8] px-3 py-1.5 font-sans text-sm font-black text-[#7D746D] hover:border-[#FBB929] dark:border-gray-700 dark:text-gray-300"
              >
                {lang === "zh" ? "关闭" : "Close"}
              </button>
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-[10rem_minmax(0,1fr)]">
              <div
                className="flex aspect-[3/4] items-center justify-center rounded-[1.5rem] border border-white/70 p-4 text-white shadow-[0_18px_40px_rgba(47,43,40,0.16)]"
                style={{
                  background: `linear-gradient(135deg, ${detailsColorA}, ${detailsColorB})`,
                }}
              >
                <PreviewIcon size={56} weight="duotone" />
              </div>
              <div className="space-y-5">
                <label className="block">
                  <span className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                    {lang === "zh" ? "图书名字" : "Book Name"}
                  </span>
                  <input
                    value={detailsTitle}
                    onChange={(event) => setDetailsTitle(event.target.value)}
                    className="mt-2 w-full rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  />
                </label>
                <label className="block">
                  <span className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                    {lang === "zh" ? "副标题" : "Subtitle"}
                  </span>
                  <input
                    value={detailsSubtitle}
                    onChange={(event) => setDetailsSubtitle(event.target.value)}
                    placeholder={lang === "zh" ? "可选" : "Optional"}
                    className="mt-2 w-full rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  />
                </label>
                <label className="block">
                  <span className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                    {lang === "zh" ? "创作主题" : "Writing Topic"}
                  </span>
                  <textarea
                    value={detailsTopic}
                    onChange={(event) => setDetailsTopic(event.target.value)}
                    className="mt-2 h-24 w-full resize-none rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm leading-6 text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  />
                  <span className="mt-1 block font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                    {lang === "zh"
                      ? "AI 会把这里当成整本书的主题方向。"
                      : "AI uses this as the book-level writing direction."}
                  </span>
                </label>
                <div>
                  <div className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                    {lang === "zh" ? "封面渐变颜色" : "Cover Gradient"}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    <ColorField
                      label={lang === "zh" ? "颜色一" : "Color 1"}
                      value={detailsColorA}
                      onChange={setDetailsColorA}
                    />
                    <ColorField
                      label={lang === "zh" ? "颜色二" : "Color 2"}
                      value={detailsColorB}
                      onChange={setDetailsColorB}
                    />
                  </div>
                </div>
                <div>
                  <div className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                    {lang === "zh" ? "封面 Icon" : "Cover Icon"}
                  </div>
                  <div className="mt-2 max-h-48 overflow-y-auto rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800">
                    <StoryCoverIconPicker
                      value={detailsIcon}
                      onChange={setDetailsIcon}
                      lang={lang}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsDetailsOpen(false)}
                className="rounded-2xl border border-[#E8DED8] px-5 py-3 font-sans text-sm font-black text-[#7D746D] hover:border-[#FBB929] dark:border-gray-700 dark:text-gray-300"
              >
                {lang === "zh" ? "取消" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleSaveDetails}
                disabled={!detailsTitle.trim()}
                className="rounded-2xl bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] shadow-[0_10px_22px_rgba(232,155,0,0.2)] transition-colors hover:bg-[#E89B00] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {lang === "zh" ? "保存" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
      <GitHubPublishWizard
        authorDefaults={{
          displayName: profile.displayName.trim() || "Goose Book Author",
        }}
        bookProject={draftProject}
        lang={lang}
        open={publishOpen}
        story={publishStory}
        onClose={() => setPublishOpen(false)}
        onPublished={(record) => {
          setPublishedShare({
            shareUrl: record.repoUrl,
            title: record.title,
          });
          setPublishOpen(false);
        }}
      />
    </main>
  );
}

function hasUsableLLMConfig(llmConfig: LLMConfig | null): llmConfig is LLMConfig {
  return Boolean(
    llmConfig?.apiKey.trim() &&
      llmConfig.endpoint.trim() &&
      llmConfig.model.trim()
  );
}

function sanitizeWorkspaceFilename(value: string) {
  return (
    value
      .replace(/[\\/:*?"<>|]/g, "")
      .replace(/\s+/g, " ")
      .trim() || "goose-book"
  );
}

function WorkspacePipelineOverview({
  activeStage,
  lang,
}: {
  activeStage?: BookChapterDraft["stage"];
  lang: "zh" | "en";
}) {
  const currentIndex = Math.max(
    0,
    WRITING_PIPELINE_STAGES.findIndex((stage) => stage.id === activeStage)
  );
  const currentStage = WRITING_PIPELINE_STAGES[currentIndex];

  return (
    <div className="rounded-[1.5rem] border border-[#E8DED8] bg-white p-4 shadow-[0_14px_32px_rgba(47,43,40,0.06)] dark:border-gray-800 dark:bg-gray-900">
      <div className="space-y-3">
        <div className="min-w-0">
          <div className="whitespace-nowrap font-sans text-xs font-black uppercase tracking-[0.12em] text-[#E89B00]">
            {lang === "zh" ? "当前阶段" : "Current Stage"}
          </div>
          <div className="mt-1 whitespace-nowrap font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
            {currentStage.label[lang]}
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-1">
          {WRITING_PIPELINE_STAGES.map((stage, index) => {
            const active = index === currentIndex;
            const done = index < currentIndex;
            return (
              <span
                key={stage.id}
                title={stage.label[lang]}
                className={`h-2 min-w-10 rounded-full ${
                  active
                    ? "bg-[#FBB929]"
                    : done
                    ? "bg-[#E89B00]/50"
                    : "bg-[#F6F1EE] dark:bg-gray-800"
                }`}
              />
            );
          })}
        </div>
      </div>
      <p className="mt-2 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
        {lang === "zh"
          ? "Pipeline 表示 AI 写作会经历的环节；你可以在任意阶段手动接管，不必按顺序完成。"
          : "Pipeline shows the AI writing stages. You can take over at any point; the stages do not have to be completed in order."}
      </p>
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800">
      <span className="block font-sans text-xs font-bold text-[#7D746D]">
        {label}
      </span>
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full cursor-pointer rounded-xl border-0 bg-transparent p-0"
      />
    </label>
  );
}
