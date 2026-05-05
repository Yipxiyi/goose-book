import type { Language } from "@/types";
import { translations } from "./translations";

export function t(key: string, lang: Language): string {
  return translations[lang]?.[key] ?? key;
}

export function getLanguageInstruction(lang: Language): string {
  if (lang === "zh") {
    return "请用中文回答，行文要自然流畅，符合中文阅读习惯。不要使用翻译腔。";
  }
  return "Please respond in natural, fluent English. Write like a native speaker.";
}
