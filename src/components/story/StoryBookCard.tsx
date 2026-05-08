"use client";

import type { Story } from "@/types";
import { StoryCover } from "./StoryCover";

interface StoryBookCardProps {
  story: Story;
  selected?: boolean;
  onClick?: () => void;
  meta?: string;
}

export function StoryBookCard({
  story,
  selected = false,
  onClick,
  meta,
}: StoryBookCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group w-full rounded-3xl border bg-white p-3 text-left transition-all dark:bg-gray-800 ${
        selected
          ? "border-goose-300 shadow-[0_16px_38px_rgba(251,185,41,0.22)]"
          : "border-gray-100 hover:-translate-y-0.5 hover:border-goose-200 hover:shadow-md dark:border-gray-700"
      }`}
    >
      <StoryCover story={story} compact />
      <div className="mt-3 font-sans text-sm font-bold leading-tight text-gray-800 dark:text-gray-100">
        {story.title}
      </div>
      <div className="mt-1 text-xs font-sans text-gray-500 dark:text-gray-400">
        {meta ?? `${story.layers.length} layer${story.layers.length === 1 ? "" : "s"}`}
      </div>
    </button>
  );
}
