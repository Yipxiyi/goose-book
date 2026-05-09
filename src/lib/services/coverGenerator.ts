import type {
  Story,
  StoryCover,
  StoryCoverEdition,
  StoryCoverIcon,
  StoryCoverPattern,
} from "@/types";

const PALETTES = [
  ["#FBB929", "#6BAA75"],
  ["#8EC5D8", "#E07A5F"],
  ["#BFA2DB", "#4A6FA5"],
  ["#F4A261", "#2A9D8F"],
  ["#D8E2DC", "#9D8189"],
  ["#C7D9B7", "#5B7052"],
  ["#F7A9A8", "#5D8AA8"],
  ["#F6D365", "#FDA085"],
  ["#A1C4FD", "#C2E9FB"],
  ["#D4FC79", "#96E6A1"],
  ["#84FAB0", "#8FD3F4"],
  ["#FBC2EB", "#A6C1EE"],
];

const PATTERNS: StoryCoverPattern[] = [
  "waves",
  "grid",
  "orb",
  "feather",
  "stars",
  "rings",
];

const ICONS: StoryCoverIcon[] = [
  "atom",
  "book",
  "brain",
  "building",
  "circuit",
  "cloud",
  "compass",
  "egg",
  "flask",
  "globe",
  "goose",
  "leaf",
  "lightning",
  "moon",
  "music",
  "paint",
  "planet",
  "rocket",
  "scales",
  "sparkle",
  "tree",
  "wave",
  "wrench",
];

const EDITIONS: StoryCoverEdition[] = [
  "vintage",
  "penguin",
  "sci-fi",
  "eastern",
  "playful",
];

const EDITION_PALETTES: Record<StoryCoverEdition, string[][]> = {
  vintage: [
    ["#8F5E3B", "#F6E6C8"],
    ["#B96F4A", "#F8E4C9"],
  ],
  penguin: [
    ["#F36B2B", "#F6F1EE"],
    ["#2F2B28", "#FBB929"],
  ],
  "sci-fi": [
    ["#284B63", "#D9F0FF"],
    ["#1F2937", "#9AE6B4"],
  ],
  eastern: [
    ["#B23A48", "#F6E7D8"],
    ["#234F3C", "#D9A441"],
  ],
  playful: PALETTES,
};

const ICON_KEYWORDS: Array<{
  icon: StoryCoverIcon;
  keywords: string[];
}> = [
  { icon: "atom", keywords: ["物理", "量子", "原子", "physics", "quantum"] },
  { icon: "brain", keywords: ["脑", "心理", "梦", "memory", "mind", "brain"] },
  { icon: "building", keywords: ["城市", "建筑", "工程", "city", "building"] },
  { icon: "circuit", keywords: ["ai", "人工智能", "芯片", "计算机", "computer"] },
  { icon: "flask", keywords: ["化学", "实验", "science", "experiment"] },
  { icon: "globe", keywords: ["世界", "地球", "地图", "earth", "world"] },
  { icon: "leaf", keywords: ["植物", "自然", "生态", "nature", "plant"] },
  { icon: "lightning", keywords: ["电", "能量", "闪电", "energy", "electric"] },
  { icon: "moon", keywords: ["月", "夜", "宇宙", "moon", "night", "space"] },
  { icon: "music", keywords: ["音乐", "声音", "节奏", "music", "sound"] },
  { icon: "paint", keywords: ["艺术", "颜色", "绘画", "art", "color"] },
  { icon: "planet", keywords: ["星球", "太空", "宇宙", "planet", "space"] },
  { icon: "rocket", keywords: ["火箭", "探索", "未来", "rocket", "future"] },
  { icon: "scales", keywords: ["法律", "公平", "规则", "law", "justice"] },
  { icon: "tree", keywords: ["树", "森林", "生命", "tree", "forest"] },
  { icon: "wave", keywords: ["海", "波", "水", "ocean", "wave", "water"] },
  { icon: "wrench", keywords: ["机械", "工具", "制造", "machine", "tool"] },
];

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pick<T>(items: T[], hash: number, offset: number): T {
  return items[(hash + offset) % items.length];
}

export function getStoryCoverSeed(story: Pick<Story, "id" | "title" | "tags" | "narrativeStyle">): string {
  return [story.id, story.title, story.tags.join(","), story.narrativeStyle].join("|");
}

function pickMatchedIcon(story: Story, hash: number): StoryCoverIcon {
  const text = [story.title, story.topic, ...story.tags].join(" ").toLowerCase();
  const matched = ICON_KEYWORDS.find((entry) =>
    entry.keywords.some((keyword) => text.includes(keyword.toLowerCase()))
  );

  return matched?.icon ?? pick(ICONS, hash, 17);
}

export function generateStoryCover(story: Story): StoryCover {
  const seed = getStoryCoverSeed(story);
  const hash = hashSeed(seed);
  const edition = pick(EDITIONS, hash, 41);
  const palette = pick(EDITION_PALETTES[edition], hash, 53);

  return {
    algorithm: "procedural-v1",
    seed,
    palette,
    pattern: pick(PATTERNS, hash, 7),
    icon: pickMatchedIcon(story, hash),
    titleLayout: pick(["center", "bottom", "spine"], hash, 29),
    edition,
    collection: story.tags[0] ?? story.narrativeStyle,
    visualTheme: `${edition}-${story.tags[0] ?? "curiosity"}`,
    createdAt: story.createdAt,
  };
}
