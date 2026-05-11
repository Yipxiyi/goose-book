"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { v4 as uuid } from "uuid";
import { ArrowSquareOut, FloppyDisk, ShareNetwork } from "@phosphor-icons/react";
import { AgentControlPanel } from "./AgentControlPanel";
import { ChapterListPanel } from "./ChapterListPanel";
import { WritingCanvas } from "./WritingCanvas";
import { WorkspaceReaderPreview } from "./WorkspaceReaderPreview";
import { PublishDialog } from "@/components/publishing/PublishDialog";
import { LineagePanel } from "@/components/remix/LineagePanel";
import {
  executeWorkspaceSkill,
  LLMService,
  mergeWorkspaceSkillResult,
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
} from "@/lib/services/writingPipeline";
import type {
  BookChapterDraft,
  BookProject,
  LLMConfig,
  PublicShareRecord,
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
  const [draftProject, setDraftProject] = useState(initialProject);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishedShare, setPublishedShare] = useState<{
    shareUrl: string;
    title: string;
  } | null>(null);
  const [runningSkillId, setRunningSkillId] = useState<string | null>(null);
  const [skillMessage, setSkillMessage] = useState("");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">(
    "saved"
  );
  const draftProjectRef = useRef(initialProject);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());
  const hasPendingSaveRef = useRef(false);

  useEffect(() => {
    const current = draftProjectRef.current;
    if (project.id !== current.id || project.updatedAt > current.updatedAt) {
      const normalizedProject = normalizeBookProject(project);
      draftProjectRef.current = normalizedProject;
      setDraftProject(normalizedProject);
      setSaveStatus("saved");
    }
  }, [project]);

  const persistProject = useCallback(
    (nextProject: BookProject) => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      hasPendingSaveRef.current = false;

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

  const scheduleSave = useCallback(
    (nextProject: BookProject) => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      hasPendingSaveRef.current = false;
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

  const flushPendingSave = useCallback(() => {
    if (!hasPendingSaveRef.current) {
      return;
    }
    persistProject(draftProjectRef.current);
  }, [persistProject]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (hasPendingSaveRef.current) {
        hasPendingSaveRef.current = false;
        const pendingProject = draftProjectRef.current;
        saveChainRef.current = saveChainRef.current
          .catch(() => undefined)
          .then(() => onSave(pendingProject))
          .catch(() => undefined);
      }
    };
  }, [onSave]);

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

  const handleRestoreSnapshot = (snapshotId: string) => {
    updateProject((current) => {
      const snapshot = current.versionHistory.find((item) => item.id === snapshotId);
      return snapshot
        ? syncOutlineWithChapters(restoreWorkspaceVersionSnapshot(current, snapshot))
        : current;
    });
  };

  const handleRunSkill = async (skillId: string) => {
    if (!hasUsableLLMConfig(llmConfig)) {
      setSkillMessage(
        lang === "zh"
          ? "请先在设置里配置并启用 API Profile。"
          : "Set up and activate an API profile in Settings first."
      );
      return;
    }

    setRunningSkillId(skillId);
    setSkillMessage(lang === "zh" ? "Goose 正在处理..." : "Goose is working...");
    try {
      const result = await executeWorkspaceSkill({
        project: draftProjectRef.current,
        skillId,
        activeChapterId: draftProjectRef.current.activeChapterId,
        lang,
        llm: new LLMService(llmConfig),
      });

      const mergedProject = mergeWorkspaceSkillResult(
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
      setRunningSkillId(null);
    }
  };

  return (
    <main
      className="mx-auto max-w-[1680px] px-4 py-6 sm:px-6 lg:px-8"
      onBlurCapture={flushPendingSave}
    >
      <header className="mb-6 rounded-[2rem] border border-[#E8DED8] bg-white p-5 shadow-[0_18px_48px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900">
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
              className="mt-2 w-full bg-transparent font-sans text-4xl font-black leading-tight text-[#2F2B28] outline-none dark:text-gray-100"
            />
            <p className="mt-2 max-w-3xl font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
              {lang === "zh"
                ? "这是图书级写作空间。先搭建结构、Story Bible 和作者声音，再逐章推进正文。"
                : "This is the book-level writing space. Shape the structure, Story Bible, and author voice before drafting chapter by chapter."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {draftProject.sourceStoryId && (
              <Link
                href={`/reader?id=${draftProject.sourceStoryId}`}
                className="inline-flex items-center gap-2 rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              >
                <ArrowSquareOut size={17} weight="bold" />
                {lang === "zh" ? "打开阅读器" : "Open Reader"}
              </Link>
            )}
            <button
              type="button"
              onClick={() => persistProject(draftProjectRef.current)}
              className="inline-flex items-center gap-2 rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00]"
            >
              <FloppyDisk size={17} weight="bold" />
              {saveStatus === "error"
                ? lang === "zh"
                  ? "保存失败"
                  : "Save failed"
                : saveStatus === "saving"
                ? lang === "zh"
                  ? "保存中"
                  : "Saving"
                : lang === "zh"
                ? "已自动保存"
                : "Autosaved"}
            </button>
            <button
              type="button"
              onClick={() => setPublishOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            >
              <ShareNetwork size={17} weight="bold" />
              {lang === "zh" ? "发布版本" : "Publish Edition"}
            </button>
          </div>
        </div>
        {publishedShare && (
          <a
            href={publishedShare.shareUrl}
            className="mt-4 inline-flex rounded-full bg-[#FFF5D6] px-4 py-2 font-sans text-sm font-black text-[#2F2B28]"
          >
            {lang === "zh" ? "打开公开版本" : "Open public edition"}:{" "}
            {publishedShare.title}
          </a>
        )}
      </header>

      {draftProject.remixAttribution && (
        <div className="mb-6">
          <LineagePanel item={draftProject} />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[20rem_minmax(0,1fr)_24rem]">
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
        <WritingCanvas
          chapter={activeChapter}
          lang={lang}
          onChange={handleChapterChange}
        />
        <AgentControlPanel
          project={draftProject}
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
          onRunSkill={handleRunSkill}
          runningSkillId={runningSkillId}
          skillMessage={skillMessage}
        />
      </div>
      <WorkspaceReaderPreview
        project={draftProject}
        activeChapter={activeChapter}
        lang={lang}
      />
      <PublishDialog
        authorDefaults={{
          id: "workspace-author",
          displayName: "Goose Book Author",
          bio: "",
          themes: [],
        }}
        layerLabel={lang === "zh" ? "Workspace" : "Workspace"}
        lang={lang}
        open={publishOpen}
        sharedLayer={2}
        story={publishStory}
        onClose={() => setPublishOpen(false)}
        onPublished={(
          payload: PublicShareRecord & { revokeToken: string; shareUrl: string }
        ) => {
          setPublishedShare({
            shareUrl: payload.shareUrl,
            title: payload.title,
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
