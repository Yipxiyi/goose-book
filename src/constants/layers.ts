import type { LayerCode } from "@/types";

export interface LayerConfig {
  code: LayerCode;
  level: number;
  readTime: number;
  readTimeLabel: { zh: string; en: string };
  description: { zh: string; en: string };
}

export const LAYERS: LayerConfig[] = [
  {
    code: "Egg",
    level: 1,
    readTime: 10,
    readTimeLabel: { zh: "10秒", en: "10s" },
    description: { zh: "一句话答案", en: "One-line answer" },
  },
  {
    code: "Gosling",
    level: 2,
    readTime: 120,
    readTimeLabel: { zh: "2分钟", en: "2min" },
    description: { zh: "快速了解", en: "Quick read" },
  },
  {
    code: "Goose",
    level: 3,
    readTime: 480,
    readTimeLabel: { zh: "8分钟", en: "8min" },
    description: { zh: "完整故事", en: "Full story" },
  },
  {
    code: "Gaggle",
    level: 4,
    readTime: 1800,
    readTimeLabel: { zh: "30分钟", en: "30min" },
    description: { zh: "深入探索", en: "Deep dive" },
  },
  {
    code: "V-Formation",
    level: 5,
    readTime: 7200,
    readTimeLabel: { zh: "2小时+", en: "2h+" },
    description: { zh: "兔子洞模式", en: "Rabbit hole" },
  },
];

export const getLayerByLevel = (level: number): LayerConfig =>
  LAYERS.find((l) => l.level === level) ?? LAYERS[0];

export const getLayerByCode = (code: LayerCode): LayerConfig =>
  LAYERS.find((l) => l.code === code) ?? LAYERS[0];
