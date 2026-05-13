"use client";

import {
  Airplane,
  Anchor,
  Atom,
  Bicycle,
  Binoculars,
  Boat,
  BookOpen,
  Brain,
  Buildings,
  CalendarStar,
  Camera,
  Car,
  ChartLine,
  Circuitry,
  Cloud,
  Compass,
  CookingPot,
  CurrencyDollar,
  Egg,
  FilmSlate,
  Fire,
  Flask,
  Flower,
  GameController,
  Gear,
  GlobeHemisphereWest,
  GraduationCap,
  Hammer,
  Heart,
  Hourglass,
  House,
  Leaf,
  Lightning,
  MagicWand,
  MapTrifold,
  Microphone,
  MoonStars,
  Mountains,
  MusicNotes,
  PaintBrush,
  Path,
  Planet,
  Plant,
  PuzzlePiece,
  Robot,
  RocketLaunch,
  Sailboat,
  Scales,
  ShieldStar,
  Sparkle,
  Star,
  Student,
  Sun,
  Train,
  Tree,
  Users,
  VideoCamera,
  WaveSine,
  Wrench,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import type { Story, StoryCover as StoryCoverModel } from "@/types";
import { generateStoryCover } from "@/lib/services/coverGenerator";
import type { StoryCoverIcon } from "@/types";

interface StoryCoverProps {
  story: Story;
  compact?: boolean;
}

interface StoryCoverArtProps {
  className?: string;
  compact?: boolean;
  cover: StoryCoverModel;
}

export const STORY_COVER_ICON_LABELS: Record<
  StoryCoverIcon,
  { zh: string; en: string }
> = {
  airplane: { zh: "飞机", en: "Airplane" },
  anchor: { zh: "锚", en: "Anchor" },
  atom: { zh: "原子", en: "Atom" },
  bicycle: { zh: "单车", en: "Bicycle" },
  binoculars: { zh: "望远镜", en: "Binoculars" },
  boat: { zh: "船", en: "Boat" },
  book: { zh: "书本", en: "Book" },
  brain: { zh: "大脑", en: "Brain" },
  building: { zh: "建筑", en: "Building" },
  calendar: { zh: "日历", en: "Calendar" },
  camera: { zh: "相机", en: "Camera" },
  car: { zh: "汽车", en: "Car" },
  chart: { zh: "趋势", en: "Chart" },
  circuit: { zh: "电路", en: "Circuit" },
  cloud: { zh: "云", en: "Cloud" },
  compass: { zh: "指南针", en: "Compass" },
  cooking: { zh: "料理", en: "Cooking" },
  currency: { zh: "货币", en: "Currency" },
  egg: { zh: "蛋", en: "Egg" },
  film: { zh: "电影", en: "Film" },
  fire: { zh: "火焰", en: "Fire" },
  flask: { zh: "实验", en: "Flask" },
  flower: { zh: "花", en: "Flower" },
  game: { zh: "游戏", en: "Game" },
  gear: { zh: "齿轮", en: "Gear" },
  globe: { zh: "地球", en: "Globe" },
  goose: { zh: "故思", en: "Goose" },
  graduation: { zh: "毕业", en: "Graduation" },
  hammer: { zh: "锤子", en: "Hammer" },
  heart: { zh: "心", en: "Heart" },
  hourglass: { zh: "沙漏", en: "Hourglass" },
  house: { zh: "房子", en: "House" },
  leaf: { zh: "叶子", en: "Leaf" },
  lightning: { zh: "闪电", en: "Lightning" },
  magic: { zh: "魔杖", en: "Magic" },
  map: { zh: "地图", en: "Map" },
  microphone: { zh: "麦克风", en: "Microphone" },
  moon: { zh: "月亮", en: "Moon" },
  mountains: { zh: "山", en: "Mountains" },
  music: { zh: "音乐", en: "Music" },
  paint: { zh: "画笔", en: "Paint" },
  path: { zh: "路径", en: "Path" },
  planet: { zh: "星球", en: "Planet" },
  plant: { zh: "植物", en: "Plant" },
  puzzle: { zh: "拼图", en: "Puzzle" },
  robot: { zh: "机器人", en: "Robot" },
  rocket: { zh: "火箭", en: "Rocket" },
  sailboat: { zh: "帆船", en: "Sailboat" },
  scales: { zh: "天平", en: "Scales" },
  shield: { zh: "盾牌", en: "Shield" },
  sparkle: { zh: "灵感", en: "Sparkle" },
  star: { zh: "星星", en: "Star" },
  student: { zh: "学习", en: "Student" },
  sun: { zh: "太阳", en: "Sun" },
  train: { zh: "火车", en: "Train" },
  tree: { zh: "树", en: "Tree" },
  users: { zh: "人群", en: "People" },
  video: { zh: "视频", en: "Video" },
  wave: { zh: "波浪", en: "Wave" },
  wrench: { zh: "工具", en: "Wrench" },
};

export const STORY_COVER_ICONS = Object.keys(
  STORY_COVER_ICON_LABELS
) as StoryCoverIcon[];

export const STORY_COVER_ICON_COMPONENTS: Record<StoryCoverIcon, Icon> = {
  airplane: Airplane,
  anchor: Anchor,
  atom: Atom,
  bicycle: Bicycle,
  binoculars: Binoculars,
  boat: Boat,
  book: BookOpen,
  brain: Brain,
  building: Buildings,
  calendar: CalendarStar,
  camera: Camera,
  car: Car,
  chart: ChartLine,
  circuit: Circuitry,
  cloud: Cloud,
  compass: Compass,
  cooking: CookingPot,
  currency: CurrencyDollar,
  egg: Egg,
  film: FilmSlate,
  fire: Fire,
  flask: Flask,
  flower: Flower,
  game: GameController,
  gear: Gear,
  globe: GlobeHemisphereWest,
  goose: BookOpen,
  graduation: GraduationCap,
  hammer: Hammer,
  heart: Heart,
  hourglass: Hourglass,
  house: House,
  leaf: Leaf,
  lightning: Lightning,
  magic: MagicWand,
  map: MapTrifold,
  microphone: Microphone,
  moon: MoonStars,
  mountains: Mountains,
  music: MusicNotes,
  paint: PaintBrush,
  path: Path,
  planet: Planet,
  plant: Plant,
  puzzle: PuzzlePiece,
  robot: Robot,
  rocket: RocketLaunch,
  sailboat: Sailboat,
  scales: Scales,
  shield: ShieldStar,
  sparkle: Sparkle,
  star: Star,
  student: Student,
  sun: Sun,
  train: Train,
  tree: Tree,
  users: Users,
  video: VideoCamera,
  wave: WaveSine,
  wrench: Wrench,
};

export function StoryCoverArt({
  className = "",
  compact = false,
  cover,
}: StoryCoverArtProps) {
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
      className={`relative overflow-hidden rounded-[0.55rem] border border-white/50 shadow-[0_18px_30px_rgba(47,43,40,0.18)] ${
        compact ? "aspect-[2/3]" : "aspect-[2/3]"
      } ${className}`}
      style={{
        background: surfaceGradient,
      }}
    >
      <div className="absolute inset-y-0 left-0 w-[10%] bg-[linear-gradient(90deg,rgba(47,43,40,0.28),rgba(255,255,255,0.1),rgba(47,43,40,0.05))]" />
      <div className="absolute inset-0 flex items-center justify-center text-white drop-shadow-[0_14px_28px_rgba(47,43,40,0.32)]">
        <CoverIcon size={compact ? 34 : 82} weight="duotone" />
      </div>
    </div>
  );
}

export function StoryCover({ story, compact = false }: StoryCoverProps) {
  const cover = story.cover ?? generateStoryCover(story);

  return <StoryCoverArt cover={cover} compact={compact} />;
}
