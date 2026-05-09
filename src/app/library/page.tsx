"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { GooseMessage } from "@/components/goose/GooseMessage";
import { ShelfView } from "@/components/library/ShelfView";
import { generateStoryShelves, mergeStoryShelves } from "@/lib/services";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import type { StoryShelf } from "@/types";

export default function LibraryPage() {
  const { preferences } = usePreferencesStore();
  const {
    loadShelves,
    loadStories,
    saveShelfAction,
    shelves: savedShelves,
    stories,
  } = useStoryStore();
  const [manualShelfTitle, setManualShelfTitle] = useState("");
  const lang = preferences.uiLanguage;

  useEffect(() => {
    void Promise.all([loadStories(), loadShelves()]);
  }, [loadShelves, loadStories]);

  const shelves = useMemo(
    () => mergeStoryShelves(generateStoryShelves(stories), savedShelves),
    [savedShelves, stories]
  );

  const handleCreateShelf = async () => {
    const title = manualShelfTitle.trim();
    if (!title) {
      return;
    }

    const now = new Date().toISOString();
    const shelf: StoryShelf = {
      id: `user-${title.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")}-${Date.now()}`,
      title,
      description:
        lang === "zh"
          ? "你手动整理出的故事书架。"
          : "A shelf arranged by you.",
      storyIds: [],
      generatedBy: "user",
      visualTheme: "collection",
      updatedAt: now,
    };

    await saveShelfAction(shelf);
    setManualShelfTitle("");
  };

  const handlePinStoryToShelf = async (storyId: string, shelfId: string) => {
    const target = shelves.find((shelf) => shelf.id === shelfId);
    if (!target) {
      return;
    }

    await saveShelfAction({
      ...target,
      storyIds: Array.from(new Set([...target.storyIds, storyId])),
      generatedBy: target.generatedBy === "user" ? "user" : "system",
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 rounded-[2rem] border border-[#E8DED8] bg-white p-6 shadow-[0_18px_48px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900">
        <p className="font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
          Shelf Universe
        </p>
        <h1 className="mt-2 font-sans text-4xl font-black text-[#2F2B28] dark:text-gray-100">
          {lang === "zh" ? "你的故事书柜宇宙" : "Your Shelf Universe"}
        </h1>
        <p className="mt-3 max-w-2xl font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
          {lang === "zh"
            ? "Goose 会根据标签、历史和好奇链接，把故事自动摆进相邻的书架。"
            : "Goose clusters stories by tags, history, and curiosity links into nearby shelves."}
        </p>
        <div className="mt-5 flex max-w-xl flex-col gap-2 sm:flex-row">
          <input
            value={manualShelfTitle}
            onChange={(event) => setManualShelfTitle(event.target.value)}
            placeholder={lang === "zh" ? "新建一个手动书架" : "Create a manual shelf"}
            className="min-w-0 flex-1 rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />
          <button
            type="button"
            onClick={() => void handleCreateShelf()}
            disabled={!manualShelfTitle.trim()}
            className="rounded-2xl bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00] disabled:opacity-50"
          >
            {lang === "zh" ? "创建书架" : "Create shelf"}
          </button>
        </div>
      </div>

      {shelves.length > 0 ? (
        <ShelfView
          shelves={shelves}
          stories={stories}
          lang={lang}
          onPinStoryToShelf={handlePinStoryToShelf}
        />
      ) : (
        <div className="grid gap-4">
          <GooseMessage>
            {lang === "zh"
              ? "书柜还空着。先生成几本故事，宇宙会自己长出来。"
              : "The shelf is still quiet. Create a few stories and the universe will start growing."}
          </GooseMessage>
          <Link
            href="/explore"
            className="inline-flex w-fit rounded-full bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] hover:bg-[#E89B00]"
          >
            {lang === "zh" ? "开始探索" : "Start exploring"}
          </Link>
        </div>
      )}
    </main>
  );
}
