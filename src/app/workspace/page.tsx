"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { resolveStoryLanguage } from "@/constants";
import {
  createBlankBookProject,
  createBookProjectFromStory,
} from "@/lib/services/writingPipeline";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";

export default function WorkspacePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectId = searchParams.get("id");
  const storyId = searchParams.get("storyId");
  const createNew = searchParams.get("new") === "1";
  const idea = searchParams.get("idea") ?? "";
  const initializedRef = useRef("");
  const [hasLoadedWorkspaceData, setHasLoadedWorkspaceData] = useState(false);
  const { preferences } = usePreferencesStore();
  const {
    bookProjects,
    loadBookProjects,
    loadStories,
    saveBookProjectAction,
    stories,
  } = useStoryStore();
  const lang = preferences.uiLanguage;

  useEffect(() => {
    setHasLoadedWorkspaceData(false);
    void Promise.all([loadBookProjects(), loadStories()]).then(() =>
      setHasLoadedWorkspaceData(true)
    );
  }, [loadBookProjects, loadStories]);

  useEffect(() => {
    const key = `${projectId ?? ""}:${storyId ?? ""}:${createNew}:${idea}`;
    if (!hasLoadedWorkspaceData || initializedRef.current === key || projectId) {
      return;
    }

    if (storyId) {
      const story = stories.find((item) => item.id === storyId);
      if (!story) {
        return;
      }

      const existing = bookProjects.find(
        (project) => project.sourceStoryId === story.id
      );
      if (existing) {
        initializedRef.current = key;
        router.replace(`/workspace?id=${existing.id}`);
        return;
      }

      initializedRef.current = key;
      const project = createBookProjectFromStory(story, preferences);
      void saveBookProjectAction(project).then(() =>
        router.replace(`/workspace?id=${project.id}`)
      );
      return;
    }

    if (createNew) {
      initializedRef.current = key;
      const project = createBlankBookProject(
        resolveStoryLanguage(
          preferences.storyLanguagePreference,
          preferences.uiLanguage
        ),
        preferences.uiLanguage,
        idea
      );
      void saveBookProjectAction(project).then(() =>
        router.replace(`/workspace?id=${project.id}`)
      );
    }
  }, [
    bookProjects,
    createNew,
    hasLoadedWorkspaceData,
    idea,
    preferences,
    projectId,
    router,
    saveBookProjectAction,
    stories,
    storyId,
  ]);

  const project = useMemo(
    () => bookProjects.find((item) => item.id === projectId) ?? null,
    [bookProjects, projectId]
  );

  if (!project) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-4 text-center">
        <div className="rounded-[2rem] border border-[#E8DED8] bg-white p-8 shadow-[0_18px_48px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900">
          <div className="font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
            Goose Workspace
          </div>
          <h1 className="mt-2 font-sans text-3xl font-black text-[#2F2B28] dark:text-gray-100">
            {lang === "zh" ? "正在准备写作空间" : "Preparing your workspace"}
          </h1>
          <p className="mt-3 font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
            {lang === "zh"
              ? "如果没有传入图书，请从探索页或阅读器进入，或创建一本新书。"
              : "Open a book from Explore or Reader, or create a new book."}
          </p>
          <button
            type="button"
            onClick={() => router.replace("/workspace?new=1")}
            className="mt-5 rounded-full bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00]"
          >
            {lang === "zh" ? "创建新书" : "Create Book"}
          </button>
        </div>
      </main>
    );
  }

  return (
    <WorkspaceShell
      project={project}
      lang={lang}
      onSave={saveBookProjectAction}
    />
  );
}
