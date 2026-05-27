import { buildDailyCuriosity } from "./dailyCuriosity";
import type { DailyCuriosityTopic, Story, StoryLanguageCode } from "@/types";

interface BuildExploreInspirationsOptions {
  date?: Date;
  language: StoryLanguageCode;
  salt?: string;
  stories: Story[];
}

export function buildExploreInspirations({
  date,
  language,
  salt,
  stories,
}: BuildExploreInspirationsOptions): DailyCuriosityTopic[] {
  const primary = buildDailyCuriosity({
    date,
    journal: [],
    language,
    salt,
    stories,
  });
  const fallback = buildDailyCuriosity({
    date,
    journal: [],
    language,
    salt: salt ? `${salt}:fallback` : "explore-fallback",
    stories,
  });

  const byId = new Map<string, DailyCuriosityTopic>();
  for (const topic of [...primary.topics, ...fallback.topics]) {
    byId.set(topic.id, topic);
  }

  return Array.from(byId.values()).slice(0, 4);
}
