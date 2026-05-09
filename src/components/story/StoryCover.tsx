"use client";

import {
  Atom,
  BookOpen,
  Brain,
  Buildings,
  Circuitry,
  Cloud,
  Compass,
  Egg,
  Flask,
  GlobeHemisphereWest,
  Leaf,
  Lightning,
  MoonStars,
  MusicNotes,
  PaintBrush,
  Planet,
  RocketLaunch,
  Scales,
  Sparkle,
  Tree,
  WaveSine,
  Wrench,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import type { Story } from "@/types";
import { generateStoryCover } from "@/lib/services/coverGenerator";
import type { StoryCoverIcon } from "@/types";

interface StoryCoverProps {
  story: Story;
  compact?: boolean;
}

export const STORY_COVER_ICON_LABELS: Record<
  StoryCoverIcon,
  { zh: string; en: string }
> = {
  atom: { zh: "原子", en: "Atom" },
  book: { zh: "书本", en: "Book" },
  brain: { zh: "大脑", en: "Brain" },
  building: { zh: "建筑", en: "Building" },
  circuit: { zh: "电路", en: "Circuit" },
  cloud: { zh: "云", en: "Cloud" },
  compass: { zh: "指南针", en: "Compass" },
  egg: { zh: "蛋", en: "Egg" },
  flask: { zh: "实验", en: "Flask" },
  globe: { zh: "地球", en: "Globe" },
  goose: { zh: "故思", en: "Goose" },
  leaf: { zh: "叶子", en: "Leaf" },
  lightning: { zh: "闪电", en: "Lightning" },
  moon: { zh: "月亮", en: "Moon" },
  music: { zh: "音乐", en: "Music" },
  paint: { zh: "画笔", en: "Paint" },
  planet: { zh: "星球", en: "Planet" },
  rocket: { zh: "火箭", en: "Rocket" },
  scales: { zh: "天平", en: "Scales" },
  sparkle: { zh: "灵感", en: "Sparkle" },
  tree: { zh: "树", en: "Tree" },
  wave: { zh: "波浪", en: "Wave" },
  wrench: { zh: "工具", en: "Wrench" },
};

export const STORY_COVER_ICONS = Object.keys(
  STORY_COVER_ICON_LABELS
) as StoryCoverIcon[];

export const STORY_COVER_ICON_COMPONENTS: Record<StoryCoverIcon, Icon> = {
  atom: Atom,
  book: BookOpen,
  brain: Brain,
  building: Buildings,
  circuit: Circuitry,
  cloud: Cloud,
  compass: Compass,
  egg: Egg,
  flask: Flask,
  globe: GlobeHemisphereWest,
  goose: BookOpen,
  leaf: Leaf,
  lightning: Lightning,
  moon: MoonStars,
  music: MusicNotes,
  paint: PaintBrush,
  planet: Planet,
  rocket: RocketLaunch,
  scales: Scales,
  sparkle: Sparkle,
  tree: Tree,
  wave: WaveSine,
  wrench: Wrench,
};

export function StoryCover({ story, compact = false }: StoryCoverProps) {
  const cover = story.cover ?? generateStoryCover(story);
  const [primary, secondary] = cover.palette;
  const CoverIcon =
    STORY_COVER_ICON_COMPONENTS[cover.icon] ?? STORY_COVER_ICON_COMPONENTS.book;
  const surfaceGradient = [
    `linear-gradient(142deg, ${primary} 0%, ${secondary} 100%)`,
    "radial-gradient(circle at 24% 16%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 34%)",
    "linear-gradient(90deg, rgba(47,43,40,0.24) 0%, rgba(47,43,40,0.08) 5%, rgba(255,255,255,0.08) 8%, rgba(255,255,255,0) 16%)",
    "linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 36%, rgba(47,43,40,0.28) 100%)",
  ].join(", ");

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
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className={`flex items-center justify-center rounded-full border border-white/36 bg-white/22 text-white shadow-[0_18px_42px_rgba(47,43,40,0.22)] backdrop-blur-sm ${
            compact ? "h-11 w-11" : "h-24 w-24"
          }`}
        >
          <CoverIcon size={compact ? 25 : 56} weight="duotone" />
        </div>
      </div>
    </div>
  );
}
