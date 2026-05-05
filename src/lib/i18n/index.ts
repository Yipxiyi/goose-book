import type { StoryLanguageCode, UILanguage } from "@/types";
import { translations } from "./translations";

export function t(key: string, lang: UILanguage): string {
  return translations[lang]?.[key] ?? key;
}

const STORY_LANGUAGE_INSTRUCTIONS: Record<StoryLanguageCode, string> = {
  "zh-CN":
    "请使用简体中文回答，行文自然流畅，符合中文阅读习惯，不要使用翻译腔。",
  "zh-TW":
    "請使用繁體中文回答，行文自然流暢，符合繁體中文閱讀習慣，不要使用翻譯腔。",
  en: "Please respond in natural, fluent English. Write like a native speaker.",
  ja: "日本語で自然かつ流暢に書いてください。翻訳調ではなく、母語話者らしい表現を使ってください。",
  ko: "한국어로 자연스럽고 유창하게 작성해주세요. 번역투를 피하고 원어민다운 표현을 사용해주세요.",
  es: "Responde en espanol natural y fluido, con un tono propio de una persona nativa y sin sonar traducido.",
  fr: "Veuillez repondre en francais naturel et fluide, avec une formulation idiomatique et sans ton de traduction.",
  de: "Bitte antworte in natuerlichem, fliessendem Deutsch und vermeide einen uebersetzten Klang.",
  it: "Rispondi in un italiano naturale e scorrevole, con un tono da madrelingua e senza suonare tradotto.",
  pt: "Responda em portugues natural e fluente, com tom de falante nativo e sem parecer traducao.",
  id: "Jawablah dalam bahasa Indonesia yang alami dan lancar, dengan gaya seperti penutur asli dan tanpa nuansa terjemahan.",
  th: "โปรดตอบเป็นภาษาไทยที่เป็นธรรมชาติและลื่นไหล ใช้สำนวนแบบเจ้าของภาษาและหลีกเลี่ยงความรู้สึกเหมือนงานแปล",
  vi: "Hay tra loi bang tieng Viet tu nhien va luu loat, theo cach dien dat cua nguoi ban ngu va khong mang van phong dich thuat.",
  ar: "يرجى الإجابة باللغة العربية بصورة طبيعية وسلسة وبأسلوب قريب من المتحدث الأصلي ومن دون نبرة مترجمة.",
  ru: "Пожалуйста, отвечайте на естественном и плавном русском языке, как носитель, без ощущения перевода.",
};

export function getLanguageInstruction(lang: StoryLanguageCode): string {
  return STORY_LANGUAGE_INSTRUCTIONS[lang] ?? STORY_LANGUAGE_INSTRUCTIONS.en;
}
