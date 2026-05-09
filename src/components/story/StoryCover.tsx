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
  const editionLabel =
    cover.edition === "sci-fi"
      ? "SCI-FI"
      : cover.edition?.toUpperCase() ?? "EDITION";
  const surfaceGradient = [
    `linear-gradient(158deg, ${primary} 0%, ${secondary} 48%, ${accent} 100%)`,
    "linear-gradient(22deg, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0) 42%)",
    "radial-gradient(ellipse at 18% 8%, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 46%)",
    "radial-gradient(ellipse at 82% 92%, rgba(47,43,40,0.22) 0%, rgba(47,43,40,0) 52%)",
  ].join(", ");
  const title =
    story.title.length > 42 ? `${story.title.slice(0, 39)}...` : story.title;

  return (
    <div
      className={`relative overflow-hidden rounded-[1.4rem] border border-white/40 shadow-[0_16px_34px_rgba(47,43,40,0.16)] ${
        compact ? "aspect-[3/4]" : "aspect-[4/5]"
      }`}
      style={{
        background: surfaceGradient,
      }}
    >
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.18),rgba(255,255,255,0)_34%,rgba(47,43,40,0.24))]" />
      {!compact && (
        <div className="absolute left-4 top-4 rounded-full border border-white/45 px-3 py-1 font-sans text-[0.58rem] font-black uppercase tracking-[0.16em] text-white/90">
          {editionLabel}
        </div>
      )}
      <div
        className={`absolute inset-x-4 ${
          cover.titleLayout === "center"
            ? "top-[58%]"
            : cover.titleLayout === "spine"
            ? "bottom-5 rotate-[-3deg]"
            : "bottom-5"
        }`}
      >
        <div className="mx-auto max-w-[82%] text-balance text-center font-sans text-sm font-black leading-[1.05] text-white drop-shadow-[0_3px_10px_rgba(47,43,40,0.38)]">
          {title}
        </div>
      </div>
    </div>
  );
}
