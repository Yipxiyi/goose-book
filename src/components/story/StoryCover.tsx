"use client";

import type { Story, StoryCover as StoryCoverModel } from "@/types";
import { generateStoryCover } from "@/lib/services/coverGenerator";

interface StoryCoverProps {
  story: Story;
  compact?: boolean;
}

function iconPath(icon: StoryCoverModel["icon"]) {
  switch (icon) {
    case "egg":
      return <ellipse cx="50" cy="48" rx="18" ry="24" />;
    case "book":
      return <path d="M28 30h26c7 0 12 5 12 12v28H40c-7 0-12-5-12-12V30Zm40 0h4c7 0 12 5 12 12v28H68V30Z" />;
    case "moon":
      return <path d="M63 25a30 30 0 1 0 24 47 25 25 0 1 1-24-47Z" />;
    case "cloud":
      return <path d="M29 61c-8 0-14-6-14-13s6-13 14-13h2c4-9 13-15 24-15 13 0 24 10 25 23h2c8 0 14 6 14 13s-6 13-14 13H29Z" />;
    case "compass":
      return <path d="M50 15a35 35 0 1 0 0 70 35 35 0 0 0 0-70Zm12 23-8 24-20 8 8-24 20-8Z" />;
    case "goose":
    default:
      return <path d="M35 66c-8-6-8-20 1-27 6-5 15-4 20 1 4-15 16-24 29-21 5 1 8 5 8 10 0 7-7 11-13 8-4-2-8-1-11 3-4 5-3 12 1 18 5 8 1 19-8 23-9 4-20 0-27-15Z" />;
  }
}

export function StoryCover({ story, compact = false }: StoryCoverProps) {
  const cover = story.cover ?? generateStoryCover(story);
  const [primary, secondary, accent] = cover.palette;
  const title =
    story.title.length > 42 ? `${story.title.slice(0, 39)}...` : story.title;

  return (
    <div
      className={`relative overflow-hidden rounded-[1.4rem] border border-black/5 shadow-[0_16px_34px_rgba(47,43,40,0.16)] ${
        compact ? "aspect-[3/4]" : "aspect-[4/5]"
      }`}
      style={{
        background: `linear-gradient(145deg, ${primary}, ${secondary})`,
      }}
    >
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            cover.pattern === "grid"
              ? `linear-gradient(${accent} 1px, transparent 1px), linear-gradient(90deg, ${accent} 1px, transparent 1px)`
              : cover.pattern === "stars"
              ? `radial-gradient(circle at 20% 30%, ${accent} 0 2px, transparent 3px), radial-gradient(circle at 70% 55%, ${accent} 0 2px, transparent 3px), radial-gradient(circle at 42% 78%, ${accent} 0 2px, transparent 3px)`
              : cover.pattern === "rings"
              ? `repeating-radial-gradient(circle at 65% 30%, transparent 0 16px, ${accent} 17px 19px)`
              : cover.pattern === "waves"
              ? `repeating-linear-gradient(135deg, transparent 0 14px, ${accent} 15px 18px)`
              : cover.pattern === "feather"
              ? `radial-gradient(ellipse at 25% 80%, ${accent} 0 12%, transparent 13%), radial-gradient(ellipse at 75% 15%, ${accent} 0 10%, transparent 11%)`
              : `radial-gradient(circle at 75% 30%, ${accent} 0 22%, transparent 23%)`,
          backgroundSize: cover.pattern === "grid" ? "18px 18px" : undefined,
        }}
      />
      <div className="absolute inset-x-4 top-4 h-2 rounded-full bg-white/45" />
      <svg
        viewBox="0 0 100 100"
        className="absolute left-1/2 top-[42%] h-24 w-24 -translate-x-1/2 -translate-y-1/2 fill-white/72 stroke-[#2F2B28]/10"
      >
        {iconPath(cover.icon)}
      </svg>
      <div
        className={`absolute inset-x-4 ${
          cover.titleLayout === "center"
            ? "top-[58%]"
            : cover.titleLayout === "spine"
            ? "bottom-5 rotate-[-3deg]"
            : "bottom-5"
        }`}
      >
        <div className="rounded-2xl bg-white/72 px-3 py-2 text-center font-sans text-sm font-bold leading-tight text-[#2F2B28] shadow-sm backdrop-blur">
          {title}
        </div>
      </div>
    </div>
  );
}
