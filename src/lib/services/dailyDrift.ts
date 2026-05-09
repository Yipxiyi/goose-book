import type { DailyCuriosity, UILanguage } from "@/types";

export function getDailyDriftCopy(
  daily: DailyCuriosity,
  lang: UILanguage
): { title: string; eyebrow: string } {
  if (lang === "zh") {
    return {
      eyebrow: "Today's Drift",
      title: "Goose 今天带回来的漂流问题",
    };
  }

  return {
    eyebrow: "Today's Drift",
    title: "Goose brought back a strange question",
  };
}
