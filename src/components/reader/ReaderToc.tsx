"use client";

import type { StoryChapter } from "@/types";

interface ReaderTocProps {
  chapters: StoryChapter[];
  activeChapterId?: string;
  onSelect: (chapter: StoryChapter) => void;
}

export function ReaderToc({ chapters, activeChapterId, onSelect }: ReaderTocProps) {
  return (
    <nav className="space-y-2">
      {chapters.map((chapter) => (
        <button
          key={chapter.id}
          type="button"
          onClick={() => onSelect(chapter)}
          className={`w-full rounded-xl px-3 py-2 text-left font-sans text-sm transition-colors ${
            chapter.id === activeChapterId
              ? "bg-goose-100 text-goose-800 dark:bg-goose-900/30 dark:text-goose-200"
              : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          }`}
        >
          <span className="block text-xs text-gray-400">
            {String(chapter.order).padStart(2, "0")}
          </span>
          {chapter.title}
        </button>
      ))}
    </nav>
  );
}
