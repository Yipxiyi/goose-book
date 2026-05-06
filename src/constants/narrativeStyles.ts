import type {
  Language,
  NarrativeStyle,
  NarrativeStylePreset,
  SystemNarrativeStyle,
} from "@/types";

export interface NarrativeStyleConfig {
  id: SystemNarrativeStyle;
  name: { zh: string; en: string };
  description: { zh: string; en: string };
  applicableTopics: string[];
}

export const NARRATIVE_STYLES: NarrativeStyleConfig[] = [
  {
    id: "story",
    name: { zh: "故事式", en: "Story" },
    description: {
      zh: "用虚构人物视角展开叙事，知识作为情节副产品自然浮现",
      en: "Narrative through a fictional character's perspective, knowledge emerges naturally",
    },
    applicableTopics: ["default"],
  },
  {
    id: "detective",
    name: { zh: "侦探式", en: "Detective" },
    description: {
      zh: "从谜题出发，层层推理，揭示真相",
      en: "Start from a mystery, layer by layer, reveal the truth",
    },
    applicableTopics: ["science", "technology", "why"],
  },
  {
    id: "timeTravel",
    name: { zh: "穿越式", en: "Time Travel" },
    description: {
      zh: "回到知识被发现的历史现场，亲历者视角讲述",
      en: "Travel back to the historical moment of discovery",
    },
    applicableTopics: ["history", "invention", "culture"],
  },
  {
    id: "conversation",
    name: { zh: "对话式", en: "Conversation" },
    description: {
      zh: "两个角色对话推进，自然展开知识",
      en: "Dialogue between two characters, knowledge unfolds naturally",
    },
    applicableTopics: ["concept", "comparison", "philosophy"],
  },
  {
    id: "experiment",
    name: { zh: "实验式", en: "Experiment" },
    description: {
      zh: "引导读者动手验证，体验式学习",
      en: "Guide readers to verify through hands-on experiments",
    },
    applicableTopics: ["physics", "chemistry", "science"],
  },
  {
    id: "poetic",
    name: { zh: "散文式", en: "Poetic" },
    description: {
      zh: "意象与隐喻传递知识，富有韵律感",
      en: "Knowledge through imagery and metaphor, rhythmic prose",
    },
    applicableTopics: ["nature", "astronomy", "universe"],
  },
  {
    id: "dictionary",
    name: { zh: "百科式", en: "Dictionary" },
    description: {
      zh: "结构清晰、信息密度高，一眼看懂",
      en: "Clear structure, high information density, instant understanding",
    },
    applicableTopics: ["reference", "definition", "term"],
  },
  {
    id: "casual",
    name: { zh: "趣说式", en: "Casual" },
    description: {
      zh: "现代口语讲正经知识，反差感强",
      en: "Serious knowledge in casual, modern language with surprising contrast",
    },
    applicableTopics: ["biography", "trivia", "funfact"],
  },
];

export const getStyleById = (id: SystemNarrativeStyle): NarrativeStyleConfig =>
  NARRATIVE_STYLES.find((s) => s.id === id) ?? NARRATIVE_STYLES[0];

export function getNarrativeStyleName(
  id: NarrativeStyle,
  language: Language,
  presets: NarrativeStylePreset[] = [],
  fallbackName?: string
): string {
  const systemStyle = NARRATIVE_STYLES.find((style) => style.id === id);
  if (systemStyle) {
    return systemStyle.name[language];
  }

  const preset = presets.find((candidate) => candidate.id === id);
  return preset?.name ?? fallbackName ?? id;
}
