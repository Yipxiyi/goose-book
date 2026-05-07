import type { Language } from "@/types";

export interface CuratedTopicSeed {
  id: string;
  topic: Record<Language, string>;
  tags: string[];
  difficulty: 1 | 2 | 3 | 4 | 5;
  seasons?: Array<"spring" | "summer" | "autumn" | "winter">;
  months?: number[];
}

export const CURATED_TOPIC_SEEDS: CuratedTopicSeed[] = [
  {
    id: "vernal-equinox",
    topic: {
      zh: "春分为什么会让白天和黑夜几乎一样长？",
      en: "Why are day and night almost the same length at the spring equinox?",
    },
    tags: ["astronomy", "season", "earth"],
    difficulty: 2,
    seasons: ["spring"],
    months: [3, 4],
  },
  {
    id: "summer-storm",
    topic: {
      zh: "夏天的雷雨为什么说来就来？",
      en: "Why do summer thunderstorms arrive so suddenly?",
    },
    tags: ["weather", "summer", "atmosphere"],
    difficulty: 2,
    seasons: ["summer"],
    months: [6, 7, 8],
  },
  {
    id: "mid-autumn-moon",
    topic: {
      zh: "中秋的月亮为什么总让人觉得特别亮？",
      en: "Why does the Mid-Autumn moon feel especially bright?",
    },
    tags: ["astronomy", "festival", "autumn"],
    difficulty: 2,
    seasons: ["autumn"],
    months: [9, 10],
  },
  {
    id: "winter-solstice",
    topic: {
      zh: "冬至为什么是一年里白天最短的一天？",
      en: "Why is the winter solstice the shortest day of the year?",
    },
    tags: ["astronomy", "winter", "earth"],
    difficulty: 2,
    seasons: ["winter"],
    months: [12, 1],
  },
  {
    id: "paper-history",
    topic: {
      zh: "纸张是怎么改变人类知识传播速度的？",
      en: "How did paper change the speed of human knowledge sharing?",
    },
    tags: ["history", "culture", "technology"],
    difficulty: 3,
  },
  {
    id: "coffee-brain",
    topic: {
      zh: "咖啡因到底是怎么骗过大脑的困意系统？",
      en: "How does caffeine trick the brain's sleepiness system?",
    },
    tags: ["biology", "brain", "everyday-life"],
    difficulty: 3,
  },
  {
    id: "subway-air",
    topic: {
      zh: "地铁隧道里的空气为什么总能被及时换掉？",
      en: "How is the air in subway tunnels refreshed so quickly?",
    },
    tags: ["engineering", "city", "physics"],
    difficulty: 3,
  },
  {
    id: "glacier-blue",
    topic: {
      zh: "冰川为什么会呈现近乎发光的蓝色？",
      en: "Why do glaciers glow with that intense blue color?",
    },
    tags: ["nature", "climate", "light"],
    difficulty: 2,
  },
  {
    id: "compass-birds",
    topic: {
      zh: "候鸟为什么几千公里都不太会迷路？",
      en: "How do migratory birds stay on course across thousands of kilometers?",
    },
    tags: ["biology", "navigation", "nature"],
    difficulty: 3,
  },
  {
    id: "museum-silence",
    topic: {
      zh: "博物馆为什么喜欢把空间做得又安静又克制？",
      en: "Why are museums designed to feel so quiet and restrained?",
    },
    tags: ["design", "culture", "psychology"],
    difficulty: 2,
  },
  {
    id: "battery-cold",
    topic: {
      zh: "为什么电池一到冬天就像突然变笨了？",
      en: "Why do batteries seem to get sluggish in winter?",
    },
    tags: ["chemistry", "winter", "technology"],
    difficulty: 2,
  },
  {
    id: "festival-fireworks",
    topic: {
      zh: "烟花为什么能在夜空里开出不同颜色？",
      en: "Why do fireworks bloom in different colors across the night sky?",
    },
    tags: ["chemistry", "festival", "light"],
    difficulty: 2,
  },
];
