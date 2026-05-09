import type { DailyCuriosity, UILanguage } from "@/types";

export function getDailyDriftCopy(
  daily: DailyCuriosity,
  lang: UILanguage
): { title: string; eyebrow: string; note: string } {
  const primary = daily.topics.find((topic) => topic.id === daily.primaryTopicId);
  const topicLabel = primary?.tags[0] ?? "drift";

  if (lang === "zh") {
    return {
      eyebrow: "Today's Drift",
      title: "Goose 今天带回来的漂流问题",
      note: `一张来自 ${topicLabel} 方向的故事明信片。`,
    };
  }

  return {
    eyebrow: "Today's Drift",
    title: "Goose brought back a strange question",
    note: `A small postcard from the ${topicLabel} shelf.`,
  };
}
