"use client";

import type { StoryBookmark, StoryChapter } from "@/types";

interface BookmarkPanelProps {
  bookmarks: StoryBookmark[];
  chapters: StoryChapter[];
  onDelete: (bookmarkId: string) => void;
  onSelect: (bookmark: StoryBookmark) => void;
}

export function BookmarkPanel({
  bookmarks,
  chapters,
  onDelete,
  onSelect,
}: BookmarkPanelProps) {
  if (bookmarks.length === 0) {
    return (
      <p className="font-sans text-sm text-gray-500 dark:text-gray-400">
        No bookmarks yet.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {bookmarks.map((bookmark) => {
        const chapter = chapters.find((item) => item.id === bookmark.chapterId);
        return (
          <div
            key={bookmark.id}
            className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800"
          >
            <button
              type="button"
              onClick={() => onSelect(bookmark)}
              className="block w-full text-left font-sans text-sm font-semibold text-gray-700 dark:text-gray-100"
            >
              {chapter?.title ?? `Layer ${bookmark.layerLevel}`}
            </button>
            {bookmark.note && (
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {bookmark.note}
              </p>
            )}
            <button
              type="button"
              onClick={() => onDelete(bookmark.id)}
              className="mt-2 font-sans text-xs text-red-500"
            >
              Delete
            </button>
          </div>
        );
      })}
    </div>
  );
}
