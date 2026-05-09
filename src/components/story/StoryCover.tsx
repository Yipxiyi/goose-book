"use client";

import type { Story } from "@/types";
import { generateStoryCover } from "@/lib/services/coverGenerator";

interface StoryCoverProps {
  story: Story;
  compact?: boolean;
}

export function StoryCover({ story, compact = false }: StoryCoverProps) {
  const cover = story.cover ?? generateStoryCover(story);
  const [primary, secondary, accent] = cover.palette;
  const title =
    story.title.length > 42 ? `${story.title.slice(0, 39)}...` : story.title;

  return (
    <div
      className={`relative overflow-hidden rounded-[1.4rem] border border-white/40 shadow-[0_16px_34px_rgba(47,43,40,0.16)] ${
        compact ? "aspect-[3/4]" : "aspect-[4/5]"
      }`}
      style={{
        background: `linear-gradient(145deg, ${primary} 0%, ${secondary} 58%, ${accent} 130%)`,
      }}
    >
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.24),rgba(255,255,255,0)_38%,rgba(47,43,40,0.18))]" />
      <div
        className={`absolute inset-x-4 ${
          cover.titleLayout === "center"
            ? "top-[58%]"
            : cover.titleLayout === "spine"
            ? "bottom-5 rotate-[-3deg]"
            : "bottom-5"
        }`}
      >
        <div className="text-balance text-center font-sans text-sm font-black leading-tight text-white drop-shadow-[0_2px_8px_rgba(47,43,40,0.32)]">
          {title}
        </div>
      </div>
    </div>
  );
}
