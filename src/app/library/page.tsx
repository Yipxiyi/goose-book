"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CaretLeft, Plus, X } from "@phosphor-icons/react";
import { AnimatedValue } from "@/components/shared/AnimatedValue";
import { StoryCover } from "@/components/story/StoryCover";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import type { Story, StoryShelf } from "@/types";

const ALL_SHELF_ID = "all";
const STORIES_PAGE_SIZE = 12;
type LibraryView = "all" | "favorites" | "recent" | "drafts" | "published";

function makeShelfId(title: string): string {
  return `user-${title.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")}-${Date.now()}`;
}

export default function LibraryPage() {
  const searchParams = useSearchParams();
  const { preferences } = usePreferencesStore();
  const {
    deleteShelfAction,
    loadShelves,
    loadStories,
    saveShelfAction,
    shelves,
    stories,
    updateStory,
  } = useStoryStore();
  const [selectedShelfId, setSelectedShelfId] = useState(ALL_SHELF_ID);
  const [draftTitle, setDraftTitle] = useState("");
  const [editingShelfId, setEditingShelfId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<LibraryView>("all");
  const [storyPage, setStoryPage] = useState(1);
  const lang = preferences.uiLanguage;

  useEffect(() => {
    void Promise.all([loadStories(), loadShelves()]);
  }, [loadShelves, loadStories]);

  const userShelves = useMemo(
    () => shelves.filter((shelf) => shelf.generatedBy === "user"),
    [shelves]
  );

  useEffect(() => {
    const shelfId = searchParams.get("shelf");
    if (shelfId && userShelves.some((shelf) => shelf.id === shelfId)) {
      setSelectedShelfId(shelfId);
    }
  }, [searchParams, userShelves]);

  const selectedShelf =
    selectedShelfId === ALL_SHELF_ID
      ? null
      : userShelves.find((shelf) => shelf.id === selectedShelfId) ?? null;
  const libraryViewStories = useMemo(() => {
    if (activeView === "favorites") {
      return stories.filter((story) => story.isFavorited);
    }
    if (activeView === "recent") {
      return stories
        .filter((story) => story.lastReadAt || story.readProgress > 0)
        .sort((left, right) =>
          (right.lastReadAt ?? right.updatedAt ?? right.createdAt).localeCompare(
            left.lastReadAt ?? left.updatedAt ?? left.createdAt
          )
        );
    }
    if (activeView === "drafts") {
      return stories.filter((story) => Boolean(story.chapters?.length));
    }
    if (activeView === "published") {
      return [];
    }
    return stories;
  }, [activeView, stories]);
  const visibleStories =
    selectedShelfId === ALL_SHELF_ID
      ? libraryViewStories
      : selectedShelf
      ? selectedShelf.storyIds
          .map((storyId) => stories.find((story) => story.id === storyId))
          .filter(Boolean) as Story[]
      : [];
  const storyTotalPages = Math.max(
    1,
    Math.ceil(visibleStories.length / STORIES_PAGE_SIZE)
  );
  const paginatedStories = visibleStories.slice(
    (storyPage - 1) * STORIES_PAGE_SIZE,
    storyPage * STORIES_PAGE_SIZE
  );

  useEffect(() => {
    setStoryPage(1);
  }, [activeView, selectedShelfId]);

  useEffect(() => {
    setStoryPage((page) => Math.min(page, storyTotalPages));
  }, [storyTotalPages]);

  const handleSaveShelf = async () => {
    const title = draftTitle.trim();
    if (!title) {
      return;
    }

    const now = new Date().toISOString();
    const existing = editingShelfId
      ? userShelves.find((shelf) => shelf.id === editingShelfId)
      : undefined;
    const shelf: StoryShelf = {
      id: existing?.id ?? makeShelfId(title),
      title,
      description:
        lang === "zh"
          ? "你自定义整理的故事书架。"
          : "A story shelf arranged by you.",
      storyIds: existing?.storyIds ?? [],
      generatedBy: "user",
      visualTheme: "collection",
      updatedAt: now,
    };

    await saveShelfAction(shelf);
    setSelectedShelfId(shelf.id);
    setEditingShelfId(null);
    setDraftTitle("");
  };

  const handleEditShelf = (shelf: StoryShelf) => {
    setEditingShelfId(shelf.id);
    setDraftTitle(shelf.title);
    setSelectedShelfId(shelf.id);
  };

  const handleDeleteShelf = async (shelf: StoryShelf) => {
    await deleteShelfAction(shelf.id);
    if (selectedShelfId === shelf.id) {
      setSelectedShelfId(ALL_SHELF_ID);
    }
  };

  const handleAddStoryToShelf = async (storyId: string, shelfId: string) => {
    const shelf = userShelves.find((item) => item.id === shelfId);
    const story = stories.find((item) => item.id === storyId);
    if (!shelf || !story) {
      return;
    }

    const now = new Date().toISOString();
    await saveShelfAction({
      ...shelf,
      storyIds: Array.from(new Set([...shelf.storyIds, storyId])),
      updatedAt: now,
    });
    await updateStory({
      ...story,
      shelfIds: Array.from(new Set([...(story.shelfIds ?? []), shelfId])),
      updatedAt: now,
    });
  };

  const handleRemoveStoryFromShelf = async (storyId: string) => {
    const story = stories.find((item) => item.id === storyId);
    if (!selectedShelf || !story) {
      return;
    }

    const now = new Date().toISOString();
    await saveShelfAction({
      ...selectedShelf,
      storyIds: selectedShelf.storyIds.filter((id) => id !== storyId),
      updatedAt: now,
    });
    await updateStory({
      ...story,
      shelfIds: (story.shelfIds ?? []).filter((id) => id !== selectedShelf.id),
      updatedAt: now,
    });
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 rounded-[2rem] border border-[#E8DED8] bg-white p-6 shadow-[0_18px_48px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900">
        <Link
          href="/explore"
          className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        >
          <CaretLeft size={16} weight="bold" />
          {lang === "zh" ? "返回" : "Back"}
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
              Shelves
            </p>
            <h1 className="mt-2 font-sans text-4xl font-black text-[#2F2B28] dark:text-gray-100">
              {lang === "zh" ? "书架" : "Shelves"}
            </h1>
            <p className="mt-3 max-w-2xl font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
              {lang === "zh"
                ? "书架由你来创建和命名。生成故事后，你可以把它们加入一个或多个自定义书架。"
                : "Shelves are created and named by you. After stories are generated, you can place them into one or more custom shelves."}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)_20rem]">
        <aside className="rounded-[1.5rem] border border-[#E8DED8] bg-white p-4 shadow-[0_14px_32px_rgba(47,43,40,0.06)] dark:border-gray-800 dark:bg-gray-900 lg:sticky lg:top-24 lg:self-start">
          <div className="mb-5">
            <div className="mb-2 font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
              {lang === "zh" ? "图书馆视图" : "Library Views"}
            </div>
            <div className="grid gap-2">
              {[
                ["all", lang === "zh" ? "全部故事" : "All Stories", stories.length],
                ["favorites", lang === "zh" ? "收藏" : "Favorites", stories.filter((story) => story.isFavorited).length],
                ["recent", lang === "zh" ? "最近阅读" : "Recently Read", stories.filter((story) => story.lastReadAt || story.readProgress > 0).length],
                ["drafts", lang === "zh" ? "草稿" : "Drafts", stories.filter((story) => Boolean(story.chapters?.length)).length],
                ["published", lang === "zh" ? "已发布" : "Published", 0],
              ].map(([view, label, count]) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => {
                    setActiveView(view as LibraryView);
                    setSelectedShelfId(ALL_SHELF_ID);
                  }}
                  className={`w-full rounded-2xl px-4 py-3 text-left font-sans text-sm font-black transition-colors ${
                    activeView === view && selectedShelfId === ALL_SHELF_ID
                      ? "bg-[#FFF5D6] text-[#2F2B28]"
                      : "text-[#7D746D] hover:bg-[#F6F1EE] dark:text-gray-300 dark:hover:bg-gray-800"
                  }`}
                >
                  {label} · <AnimatedValue value={String(count)} />
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveView("all");
              setSelectedShelfId(ALL_SHELF_ID);
            }}
            className={`mb-2 w-full rounded-2xl px-4 py-3 text-left font-sans text-sm font-black transition-colors ${
              activeView === "all" && selectedShelfId === ALL_SHELF_ID
                ? "bg-[#FFF5D6] text-[#2F2B28]"
                : "text-[#7D746D] hover:bg-[#F6F1EE]"
            }`}
          >
            {lang === "zh" ? "全部故事" : "All stories"} ·{" "}
            <AnimatedValue value={stories.length} />
          </button>

          <div className="space-y-2">
            {userShelves.map((shelf) => (
              <div
                key={shelf.id}
                className={`rounded-2xl border p-3 transition-colors ${
                  selectedShelfId === shelf.id
                    ? "border-[#FBB929] bg-[#FFF5D6]"
                    : "border-[#E8DED8] bg-[#F6F1EE] dark:border-gray-700 dark:bg-gray-800"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedShelfId(shelf.id)}
                  className="block w-full text-left font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100"
                >
                  {shelf.title}
                </button>
                <div className="mt-1 text-xs font-sans text-[#7D746D] dark:text-gray-400">
                  <AnimatedValue value={shelf.storyIds.length} />{" "}
                  {lang === "zh" ? "本故事" : "stories"}
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEditShelf(shelf)}
                    className="rounded-full border border-[#E8DED8] px-3 py-1 text-xs font-sans font-bold text-[#7D746D] hover:border-[#FBB929]"
                  >
                    {lang === "zh" ? "编辑" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteShelf(shelf)}
                    className="rounded-full border border-red-200 px-3 py-1 text-xs font-sans font-bold text-red-600 hover:bg-red-50"
                  >
                    {lang === "zh" ? "删除" : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-2xl border border-dashed border-[#E8DED8] p-3 dark:border-gray-700">
            <input
              value={draftTitle}
              onChange={(event) => setDraftTitle(event.target.value)}
              placeholder={lang === "zh" ? "新书架名称" : "Shelf name"}
              className="w-full rounded-xl border border-[#E8DED8] bg-white px-3 py-2 text-sm font-sans text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
            <button
              type="button"
              onClick={() => void handleSaveShelf()}
              disabled={!draftTitle.trim()}
              className="mt-3 w-full rounded-xl bg-[#FBB929] px-4 py-2 text-sm font-sans font-black text-[#2F2B28] hover:bg-[#E89B00] disabled:opacity-50"
            >
              {editingShelfId
                ? lang === "zh"
                  ? "保存书架"
                  : "Save shelf"
                : lang === "zh"
                ? "创建书架"
                : "Create shelf"}
            </button>
          </div>
        </aside>

        <section className="min-w-0">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-sans text-2xl font-black text-[#2F2B28] dark:text-gray-100">
                {selectedShelf?.title ??
                  (activeView === "favorites"
                    ? lang === "zh"
                      ? "收藏"
                      : "Favorites"
                    : activeView === "recent"
                    ? lang === "zh"
                      ? "最近阅读"
                      : "Recently Read"
                    : activeView === "drafts"
                    ? lang === "zh"
                      ? "草稿"
                      : "Drafts"
                    : activeView === "published"
                    ? lang === "zh"
                      ? "已发布"
                      : "Published"
                    : lang === "zh"
                    ? "全部故事"
                    : "All stories")}
              </h2>
              <p className="mt-1 text-sm font-sans text-[#7D746D] dark:text-gray-400">
                {selectedShelf
                  ? lang === "zh"
                    ? "右上角进入编辑模式时，可以把故事移出当前书架。"
                    : "Use the remove action on a story to take it out of this shelf."
                  : lang === "zh"
                  ? "从全部故事中选择一本阅读，或加入你自定义的书架。"
                  : "Open a story, or place it into one of your custom shelves."}
              </p>
            </div>
            <Link
              href="/explore"
              className="w-fit rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] hover:bg-[#E89B00]"
            >
              {lang === "zh" ? "创建新故事" : "Create story"}
            </Link>
          </div>

          {visibleStories.length > 0 ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {paginatedStories.map((story) => (
                  <StoryTile
                    key={story.id}
                    story={story}
                    shelves={userShelves}
                    selectedShelfId={selectedShelf?.id}
                    lang={lang}
                    onAddStoryToShelf={handleAddStoryToShelf}
                    onRemoveStoryFromShelf={handleRemoveStoryFromShelf}
                  />
                ))}
              </div>
              {visibleStories.length > STORIES_PAGE_SIZE && (
                <div className="mt-5 flex items-center justify-center gap-3 font-sans text-sm font-black text-[#7D746D] dark:text-gray-300">
                  <button
                    type="button"
                    onClick={() =>
                      setStoryPage((page) => Math.max(1, page - 1))
                    }
                    disabled={storyPage <= 1}
                    className="rounded-full border border-[#E8DED8] bg-white px-4 py-2 transition-colors hover:border-[#FBB929] disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900"
                  >
                    {lang === "zh" ? "上一页" : "Previous"}
                  </button>
                  <span>
                    <AnimatedValue value={`${storyPage}/${storyTotalPages}`} />
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setStoryPage((page) =>
                        Math.min(storyTotalPages, page + 1)
                      )
                    }
                    disabled={storyPage >= storyTotalPages}
                    className="rounded-full border border-[#E8DED8] bg-white px-4 py-2 transition-colors hover:border-[#FBB929] disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900"
                  >
                    {lang === "zh" ? "下一页" : "Next"}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-[1.5rem] border border-dashed border-[#E8DED8] bg-white p-8 text-center font-sans text-sm text-[#7D746D] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
              {lang === "zh"
                ? "这个书架还没有故事。"
                : "This shelf does not have stories yet."}
            </div>
          )}
        </section>
        <aside className="hidden rounded-[1.5rem] border border-[#E8DED8] bg-white p-4 shadow-[0_14px_32px_rgba(47,43,40,0.05)] dark:border-gray-800 dark:bg-gray-900 lg:sticky lg:top-24 lg:block lg:self-start">
          <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
            {lang === "zh" ? "图书预览" : "Book Preview"}
          </div>
          {paginatedStories[0] ? (
            <div className="mt-4">
              <StoryCover story={paginatedStories[0]} />
              <h3 className="mt-4 line-clamp-3 font-sans text-lg font-black leading-tight text-[#2F2B28] dark:text-gray-100">
                {paginatedStories[0].title}
              </h3>
              <div className="mt-3 grid gap-2 font-sans text-sm font-bold text-[#7D746D] dark:text-gray-400">
                <div>
                  {lang === "zh" ? "进度" : "Progress"} ·{" "}
                  <AnimatedValue
                    value={`${Math.round((paginatedStories[0].readProgress ?? 0) * 100)}%`}
                  />
                </div>
                <div>
                  {lang === "zh" ? "标签" : "Tags"} ·{" "}
                  {paginatedStories[0].tags.slice(0, 3).join(", ") ||
                    (lang === "zh" ? "暂无" : "None")}
                </div>
                <div>
                  {lang === "zh" ? "发布状态" : "Publish State"} ·{" "}
                  {activeView === "published"
                    ? lang === "zh"
                      ? "已发布"
                      : "Published"
                    : lang === "zh"
                    ? "本地"
                    : "Local"}
                </div>
              </div>
              <Link
                href={`/reader?id=${paginatedStories[0].id}`}
                className="mt-4 inline-flex w-full justify-center rounded-2xl bg-[#FBB929] px-4 py-3 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00]"
              >
                {lang === "zh" ? "开始阅读" : "Start Reading"}
              </Link>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-[#E8DED8] p-4 font-sans text-sm font-bold text-[#7D746D] dark:border-gray-700 dark:text-gray-400">
              {lang === "zh" ? "选择一个有图书的视图。" : "Choose a view with books."}
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

function StoryTile({
  story,
  shelves,
  selectedShelfId,
  lang,
  onAddStoryToShelf,
  onRemoveStoryFromShelf,
}: {
  story: Story;
  shelves: StoryShelf[];
  selectedShelfId?: string;
  lang: "zh" | "en";
  onAddStoryToShelf: (storyId: string, shelfId: string) => Promise<void>;
  onRemoveStoryFromShelf: (storyId: string) => Promise<void>;
}) {
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const joinedShelves = shelves.filter(
    (shelf) =>
      shelf.storyIds.includes(story.id) || story.shelfIds?.includes(shelf.id)
  );
  const joinedShelfIds = new Set(joinedShelves.map((shelf) => shelf.id));
  const availableShelves = shelves.filter(
    (shelf) => !joinedShelfIds.has(shelf.id)
  );
  const canAssignToShelf = !selectedShelfId && availableShelves.length > 0;

  return (
    <article className="rounded-[1.25rem] border border-[#E8DED8] bg-white p-4 shadow-[0_14px_32px_rgba(47,43,40,0.06)] transition-transform hover:-translate-y-0.5 dark:border-gray-800 dark:bg-gray-900">
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4">
        <Link href={`/reader?id=${story.id}`} className="block">
          <StoryCover story={story} compact />
        </Link>
        <div className="min-w-0">
          <Link
            href={`/reader?id=${story.id}`}
            className="line-clamp-2 font-sans font-black leading-tight text-[#2F2B28] hover:text-[#E89B00] dark:text-gray-100"
          >
            {story.title}
          </Link>
          <div className="mt-2 text-xs font-sans text-[#7D746D] dark:text-gray-400">
            {new Date(story.createdAt).toLocaleDateString(
              lang === "zh" ? "zh-CN" : "en-US"
            )}{" "}
            ·{" "}
            <AnimatedValue
              value={`${Math.round((story.readProgress ?? 0) * 100)}%`}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {joinedShelves.map((shelf) => (
              <span
                key={shelf.id}
                className="rounded-full border border-[#FBB929]/40 bg-[#FFF5D6] px-2 py-1 text-[0.68rem] font-sans font-bold text-[#8A5B00] dark:border-goose-700 dark:bg-goose-900/20 dark:text-goose-200"
              >
                {shelf.title}
              </span>
            ))}
            {story.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[#F6F1EE] px-2 py-1 text-[0.68rem] font-sans font-bold text-[#7D746D] dark:bg-gray-800 dark:text-gray-300"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        {canAssignToShelf ? (
          <button
            type="button"
            onClick={() => setIsAssignOpen(true)}
            className="inline-flex items-center gap-2 rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-3 py-2 font-sans text-xs font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          >
            <Plus size={17} weight="bold" />
            {lang === "zh" ? "加入书架" : "Add to shelf"}
          </button>
        ) : (
          <div className="text-xs font-sans font-bold text-[#7D746D] dark:text-gray-400">
            {joinedShelves.length > 0
              ? lang === "zh"
                ? "已归入书架"
                : "Already shelved"
              : lang === "zh"
              ? "先创建书架后再整理"
              : "Create a shelf to organize"}
          </div>
        )}
        {selectedShelfId && (
          <button
            type="button"
            onClick={() => void onRemoveStoryFromShelf(story.id)}
            className="rounded-xl border border-red-200 px-3 py-2 text-xs font-sans font-bold text-red-600 hover:bg-red-50"
          >
            {lang === "zh" ? "移出当前书架" : "Remove from shelf"}
          </button>
        )}
      </div>
      {isAssignOpen && (
        <ShelfAssignDialog
          story={story}
          shelves={availableShelves}
          lang={lang}
          onClose={() => setIsAssignOpen(false)}
          onAddStoryToShelf={async (storyId, shelfId) => {
            await onAddStoryToShelf(storyId, shelfId);
            setIsAssignOpen(false);
          }}
        />
      )}
    </article>
  );
}

function ShelfAssignDialog({
  story,
  shelves,
  lang,
  onClose,
  onAddStoryToShelf,
}: {
  story: Story;
  shelves: StoryShelf[];
  lang: "zh" | "en";
  onClose: () => void;
  onAddStoryToShelf: (storyId: string, shelfId: string) => Promise<void>;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2F2B28]/35 px-4 py-6 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[2rem] border border-[#E8DED8] bg-white p-5 shadow-[0_28px_80px_rgba(47,43,40,0.22)] dark:border-gray-700 dark:bg-gray-900">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
              {lang === "zh" ? "选择书架" : "Choose shelf"}
            </div>
            <h3 className="mt-1 line-clamp-2 font-sans text-xl font-black text-[#2F2B28] dark:text-gray-100">
              {story.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E8DED8] text-[#7D746D] transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:text-gray-300"
            aria-label={lang === "zh" ? "关闭" : "Close"}
          >
            <X size={16} weight="bold" />
          </button>
        </div>
        <div className="grid gap-2">
          {shelves.map((shelf) => (
            <button
              key={shelf.id}
              type="button"
              onClick={() => void onAddStoryToShelf(story.id, shelf.id)}
              className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 text-left font-sans text-sm font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            >
              {shelf.title}
            </button>
          ))}
        </div>
        {shelves.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#E8DED8] bg-[#F6F1EE] p-4 text-sm font-sans font-bold text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
            {lang === "zh"
              ? "这本故事已经在所有书架里。"
              : "This story is already on every shelf."}
          </div>
        )}
      </div>
    </div>
  );
}
