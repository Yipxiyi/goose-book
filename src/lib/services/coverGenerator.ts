import type {
  Story,
  StoryCover,
  StoryCoverEdition,
  StoryCoverIcon,
  StoryCoverPattern,
} from "@/types";

const PALETTES = [
  ["#FBB929", "#F6F1EE", "#6BAA75"],
  ["#8EC5D8", "#FFF3C7", "#E07A5F"],
  ["#BFA2DB", "#F6F1EE", "#4A6FA5"],
  ["#F4A261", "#FAF3DD", "#2A9D8F"],
  ["#D8E2DC", "#FFE5D9", "#9D8189"],
  ["#C7D9B7", "#FFF7D6", "#5B7052"],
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
  "goose",
  "egg",
  "book",
  "moon",
  "cloud",
  "compass",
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
    ["#8F5E3B", "#F6E6C8", "#2F2B28"],
    ["#B96F4A", "#F8E4C9", "#6B3F2A"],
  ],
  penguin: [
    ["#F36B2B", "#F6F1EE", "#2F2B28"],
    ["#2F2B28", "#F6F1EE", "#FBB929"],
  ],
  "sci-fi": [
    ["#284B63", "#D9F0FF", "#FBB929"],
    ["#1F2937", "#BFE7FF", "#9AE6B4"],
  ],
  eastern: [
    ["#B23A48", "#F6E7D8", "#2F2B28"],
    ["#234F3C", "#F4E7C5", "#D9A441"],
  ],
  playful: PALETTES,
};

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
    icon: pick(ICONS, hash, 17),
    titleLayout: pick(["center", "bottom", "spine"], hash, 29),
    edition,
    collection: story.tags[0] ?? story.narrativeStyle,
    visualTheme: `${edition}-${story.tags[0] ?? "curiosity"}`,
    createdAt: story.createdAt,
  };
}
