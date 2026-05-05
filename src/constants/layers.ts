import type { LayerCode } from "@/types";

export interface LayerConfig {
  code: LayerCode;
  level: number;
  readTime: number;
  readTimeLabel: { zh: string; en: string };
  displayName: { zh: string; en: string };
  description: { zh: string; en: string };
}

export const LAYERS: LayerConfig[] = [
  {
    code: "Egg",
    level: 1,
    readTime: 10,
    readTimeLabel: { zh: "10秒", en: "10s" },
    displayName: { zh: "蛋壳速览", en: "Egg Snapshot" },
    description: {
      zh: "约 1 分钟，快速理解核心概念。",
      en: "About 1 minute to grasp the core idea quickly.",
    },
  },
  {
    code: "Gosling",
    level: 2,
    readTime: 120,
    readTimeLabel: { zh: "2分钟", en: "2min" },
    displayName: { zh: "小鹅入门", en: "Gosling Intro" },
    description: {
      zh: "约 5 分钟，用轻量故事讲清基础脉络。",
      en: "About 5 minutes with a light narrative that explains the basics.",
    },
  },
  {
    code: "Goose",
    level: 3,
    readTime: 480,
    readTimeLabel: { zh: "8分钟", en: "8min" },
    displayName: { zh: "成鹅精读", en: "Goose Deep Read" },
    description: {
      zh: "约 15 分钟，完整展开背景、机制与例子。",
      en: "About 15 minutes with fuller background, mechanisms, and examples.",
    },
  },
  {
    code: "Gaggle",
    level: 4,
    readTime: 1800,
    readTimeLabel: { zh: "30分钟", en: "30min" },
    displayName: { zh: "鹅群深潜", en: "Gaggle Deep Dive" },
    description: {
      zh: "约 30 分钟，结构化专题探索。",
      en: "About 30 minutes for a structured topical exploration.",
    },
  },
  {
    code: "V-Formation",
    level: 5,
    readTime: 7200,
    readTimeLabel: { zh: "2小时+", en: "2h+" },
    displayName: { zh: "雁阵远航", en: "V-Formation Journey" },
    description: {
      zh: "约 2 小时，多分支兔子洞探索。",
      en: "Around 2 hours with a branching rabbit-hole journey.",
    },
  },
];

export const getLayerByLevel = (level: number): LayerConfig =>
  LAYERS.find((l) => l.level === level) ?? LAYERS[0];

export const getLayerByCode = (code: LayerCode): LayerConfig =>
  LAYERS.find((l) => l.code === code) ?? LAYERS[0];
