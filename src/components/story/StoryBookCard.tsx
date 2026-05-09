"use client";

import type { Story } from "@/types";
import { AnimatedValue } from "@/components/shared/AnimatedValue";
import { StoryCover } from "./StoryCover";

interface StoryBookCardProps {
  story: Story;
  selected?: boolean;
  onClick?: () => void;
  meta?: string;
  variant?: "card" | "row";
  compactOnly?: boolean;
}

export function StoryBookCard({
  story,
  selected = false,
  onClick,
  meta,
  variant = "card",
  compactOnly = false,
}: StoryBookCardProps) {
  if (compactOnly) {
    return <StoryCover story={story} compact />;
  }

  if (variant === "row") {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`group grid w-full grid-cols-[4.25rem_minmax(0,1fr)] items-center gap-3 rounded-[1.35rem] border bg-white p-2 text-left transition-all dark:bg-gray-800 ${
          selected
            ? "border-[#FBB929] shadow-[0_12px_28px_rgba(251,185,41,0.22)]"
            : "border-[#E8DED8] hover:-translate-y-0.5 hover:border-[#FBB929]/70 hover:shadow-[0_12px_26px_rgba(47,43,40,0.08)] dark:border-gray-700"
        }`}
      >
        <StoryCover story={story} compact />
        <span className="min-w-0">
          <span className="block truncate font-sans text-sm font-black leading-tight text-[#2F2B28] dark:text-gray-100">
            {story.title}
          </span>
          <span className="mt-2 block truncate text-xs font-sans font-medium text-[#7D746D] dark:text-gray-400">
            <AnimatedValue
              value={
                meta ??
                `${story.layers.length} layer${story.layers.length === 1 ? "" : "s"}`
              }
            />
          </span>
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group w-full rounded-[1.75rem] border bg-white p-3 text-left transition-all dark:bg-gray-800 ${
        selected
          ? "border-[#FBB929] shadow-[0_16px_38px_rgba(251,185,41,0.22)]"
          : "border-[#E8DED8] hover:-translate-y-0.5 hover:border-[#FBB929]/70 hover:shadow-[0_16px_34px_rgba(47,43,40,0.1)] dark:border-gray-700"
      }`}
    >
      <StoryCover story={story} compact />
      <div className="mt-3 font-sans text-sm font-black leading-tight text-[#2F2B28] dark:text-gray-100">
        {story.title}
      </div>
      <div className="mt-1 text-xs font-sans font-medium text-[#7D746D] dark:text-gray-400">
        <AnimatedValue
          value={
            meta ??
            `${story.layers.length} layer${story.layers.length === 1 ? "" : "s"}`
          }
        />
      </div>
    </button>
  );
}
