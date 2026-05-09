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
  const surfaceGradient = [
    `linear-gradient(142deg, ${primary} 0%, ${secondary} 54%, ${accent} 100%)`,
    "radial-gradient(circle at 24% 16%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 34%)",
    "linear-gradient(90deg, rgba(47,43,40,0.24) 0%, rgba(47,43,40,0.08) 5%, rgba(255,255,255,0.08) 8%, rgba(255,255,255,0) 16%)",
    "linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 36%, rgba(47,43,40,0.28) 100%)",
  ].join(", ");
  const title =
    story.title.length > (compact ? 34 : 58)
      ? `${story.title.slice(0, compact ? 31 : 55)}...`
      : story.title;

  return (
    <div
      className={`relative overflow-hidden rounded-[0.45rem] border border-white/50 shadow-[0_18px_30px_rgba(47,43,40,0.18)] ${
        compact ? "aspect-[2/3]" : "aspect-[2/3]"
      }`}
      style={{
        background: surfaceGradient,
      }}
    >
      <div className="absolute inset-y-0 left-0 w-[10%] bg-[linear-gradient(90deg,rgba(47,43,40,0.28),rgba(255,255,255,0.1),rgba(47,43,40,0.05))]" />
      {!compact && (
        <div className="absolute left-[15%] right-5 top-5 font-sans text-[0.58rem] font-black uppercase tracking-[0.18em] text-white/80">
          Goose Book
        </div>
      )}
      <div className="absolute bottom-[12%] left-[15%] right-5">
        <div
          className={`text-balance font-sans font-black leading-[1.04] text-white drop-shadow-[0_4px_14px_rgba(47,43,40,0.42)] ${
            compact ? "text-[0.78rem]" : "text-2xl"
          }`}
        >
          {title}
        </div>
        {!compact && story.tags[0] && (
          <div className="mt-4 max-w-full truncate font-sans text-xs font-bold text-white/76">
            {story.tags[0]}
          </div>
        )}
      </div>
    </div>
  );
}
