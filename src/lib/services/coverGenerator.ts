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
  "airplane",
  "anchor",
  "atom",
  "bicycle",
  "binoculars",
  "boat",
  "book",
  "brain",
  "building",
  "calendar",
  "camera",
  "car",
  "chart",
  "circuit",
  "cloud",
  "compass",
  "cooking",
  "currency",
  "egg",
  "film",
  "fire",
  "flask",
  "flower",
  "game",
  "gear",
  "globe",
  "goose",
  "graduation",
  "hammer",
  "heart",
  "hourglass",
  "house",
  "leaf",
  "lightning",
  "magic",
  "map",
  "microphone",
  "moon",
  "mountains",
  "music",
  "paint",
  "path",
  "planet",
  "plant",
  "puzzle",
  "robot",
  "rocket",
  "sailboat",
  "scales",
  "shield",
  "sparkle",
  "star",
  "student",
  "sun",
  "train",
  "tree",
  "users",
  "video",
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
  { icon: "airplane", keywords: ["飞机", "航空", "飞行", "airplane", "flight"] },
  { icon: "anchor", keywords: ["港口", "船锚", "海运", "anchor", "harbor"] },
  { icon: "bicycle", keywords: ["自行车", "单车", "骑行", "bicycle", "cycling"] },
  { icon: "binoculars", keywords: ["观察", "观测", "望远镜", "observe"] },
  { icon: "boat", keywords: ["船", "航海", "渡轮", "boat", "ship"] },
  { icon: "brain", keywords: ["脑", "心理", "梦", "memory", "mind", "brain"] },
  { icon: "building", keywords: ["城市", "建筑", "工程", "city", "building"] },
  { icon: "calendar", keywords: ["节日", "时间", "日期", "calendar", "festival"] },
  { icon: "camera", keywords: ["摄影", "照片", "影像", "camera", "photo"] },
  { icon: "car", keywords: ["汽车", "交通", "驾驶", "car", "driving"] },
  { icon: "chart", keywords: ["经济", "数据", "趋势", "chart", "data"] },
  { icon: "circuit", keywords: ["ai", "人工智能", "芯片", "计算机", "computer"] },
  { icon: "cooking", keywords: ["食物", "料理", "烹饪", "food", "cooking"] },
  { icon: "currency", keywords: ["钱", "金融", "货币", "finance", "money"] },
  { icon: "film", keywords: ["电影", "影视", "镜头", "film", "movie"] },
  { icon: "fire", keywords: ["火", "燃烧", "热", "fire", "heat"] },
  { icon: "flask", keywords: ["化学", "实验", "science", "experiment"] },
  { icon: "flower", keywords: ["花", "园艺", "flower", "garden"] },
  { icon: "game", keywords: ["游戏", "玩家", "game", "play"] },
  { icon: "gear", keywords: ["系统", "机制", "齿轮", "system"] },
  { icon: "globe", keywords: ["世界", "地球", "地图", "earth", "world"] },
  { icon: "graduation", keywords: ["学校", "教育", "大学", "education"] },
  { icon: "hammer", keywords: ["建造", "施工", "锤", "build"] },
  { icon: "heart", keywords: ["爱", "情感", "关系", "heart", "love"] },
  { icon: "hourglass", keywords: ["历史", "时间", "古代", "history", "time"] },
  { icon: "house", keywords: ["家", "房子", "居住", "home", "house"] },
  { icon: "leaf", keywords: ["植物", "自然", "生态", "nature", "plant"] },
  { icon: "lightning", keywords: ["电", "能量", "闪电", "energy", "electric"] },
  { icon: "magic", keywords: ["魔法", "幻想", "神秘", "magic"] },
  { icon: "map", keywords: ["路线", "旅行", "地图", "map", "travel"] },
  { icon: "microphone", keywords: ["声音", "播客", "说话", "voice", "podcast"] },
  { icon: "moon", keywords: ["月", "夜", "宇宙", "moon", "night", "space"] },
  { icon: "mountains", keywords: ["山", "地理", "地貌", "mountain"] },
  { icon: "music", keywords: ["音乐", "声音", "节奏", "music", "sound"] },
  { icon: "paint", keywords: ["艺术", "颜色", "绘画", "art", "color"] },
  { icon: "path", keywords: ["路径", "旅程", "道路", "path", "route"] },
  { icon: "planet", keywords: ["星球", "太空", "宇宙", "planet", "space"] },
  { icon: "puzzle", keywords: ["谜题", "逻辑", "问题", "puzzle", "logic"] },
  { icon: "robot", keywords: ["机器人", "自动化", "robot"] },
  { icon: "rocket", keywords: ["火箭", "探索", "未来", "rocket", "future"] },
  { icon: "sailboat", keywords: ["帆船", "航行", "sail"] },
  { icon: "scales", keywords: ["法律", "公平", "规则", "law", "justice"] },
  { icon: "shield", keywords: ["安全", "保护", "隐私", "security", "privacy"] },
  { icon: "star", keywords: ["星", "天文", "star", "astronomy"] },
  { icon: "student", keywords: ["学习", "学生", "课程", "study", "student"] },
  { icon: "sun", keywords: ["太阳", "白天", "气候", "sun", "climate"] },
  { icon: "train", keywords: ["火车", "铁路", "高铁", "train"] },
  { icon: "tree", keywords: ["树", "森林", "生命", "tree", "forest"] },
  { icon: "users", keywords: ["社会", "人群", "文化", "society", "people"] },
  { icon: "video", keywords: ["视频", "影像", "直播", "video"] },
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
