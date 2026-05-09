import { CURATED_TOPIC_SEEDS } from "@/constants";
import type {
  CuriosityJournalEntry,
  DailyCuriosity,
  DailyCuriosityTopic,
  InterestProfileSnapshot,
  Language,
  Story,
  StoryLanguageCode,
  TopicSubmission,
} from "@/types";

interface DailyCuriosityOptions {
  date?: Date;
  journal: CuriosityJournalEntry[];
  language: StoryLanguageCode;
  stories: Story[];
  submissions?: TopicSubmission[];
  salt?: string;
}

const TOPIC_TAG_KEYWORDS: Array<{
  label: string;
  keywords: string[];
}> = [
  { label: "astronomy", keywords: ["宇宙", "月亮", "太阳", "星", "astronomy", "moon", "sun", "planet", "space"] },
  { label: "biology", keywords: ["生命", "动物", "鸟", "脑", "biology", "brain", "bird", "body"] },
  { label: "history", keywords: ["历史", "起源", "发明", "history", "origin", "invention"] },
  { label: "technology", keywords: ["技术", "网络", "wifi", "ai", "technology", "internet", "battery"] },
  { label: "physics", keywords: ["物理", "光", "力", "physics", "light", "energy", "tunnel"] },
  { label: "chemistry", keywords: ["化学", "分子", "chemistry", "molecule", "coffee", "caffeine"] },
  { label: "nature", keywords: ["自然", "天气", "气候", "nature", "weather", "climate", "glacier"] },
  { label: "culture", keywords: ["文化", "节日", "博物馆", "culture", "festival", "museum"] },
  { label: "design", keywords: ["设计", "建筑", "design", "architecture"] },
  { label: "city", keywords: ["地铁", "城市", "subway", "city", "urban"] },
];

function getSeason(month: number): "spring" | "summer" | "autumn" | "winter" {
  if (month >= 2 && month <= 4) {
    return "spring";
  }
  if (month >= 5 && month <= 7) {
    return "summer";
  }
  if (month >= 8 && month <= 10) {
    return "autumn";
  }
  return "winter";
}

function toUILanguage(language: StoryLanguageCode): Language {
  return language.startsWith("zh") ? "zh" : "en";
}

function hashText(value: string): number {
  return value.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

function buildTopicPool(
  language: StoryLanguageCode,
  submissions: TopicSubmission[] = []
): DailyCuriosityTopic[] {
  const uiLanguage = toUILanguage(language);
  const curated = CURATED_TOPIC_SEEDS.map((seed) => ({
    id: seed.id,
    topic: seed.topic[uiLanguage],
    tags: seed.tags,
    difficulty: seed.difficulty,
    source: "curated" as const,
    language,
  }));

  const localSubmissions = submissions
    .filter((submission) => submission.language === language)
    .map((submission) => ({
      id: submission.id,
      topic: submission.topic,
      tags: submission.tags,
      difficulty: 2 as const,
      source: "submission" as const,
      language,
    }));

  return [...localSubmissions, ...curated];
}

function getRecentTopicSet(
  journal: CuriosityJournalEntry[],
  now: Date
): Set<string> {
  const cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  return new Set(
    journal
      .filter((entry) => new Date(entry.createdAt) >= cutoff)
      .map((entry) => entry.topic.trim().toLowerCase())
  );
}

function getInterestWeights(
  journal: CuriosityJournalEntry[],
  stories: Story[]
): Map<string, number> {
  const weights = new Map<string, number>();

  for (const entry of journal) {
    const journalWeight = new Date(entry.createdAt) > new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
      ? 3
      : 1;
    for (const tag of entry.tags) {
      weights.set(tag, (weights.get(tag) ?? 0) + journalWeight);
    }
  }

  for (const story of stories) {
    if (!story.isFavorited) {
      continue;
    }

    for (const tag of story.tags) {
      weights.set(tag, (weights.get(tag) ?? 0) + 4);
    }
  }

  return weights;
}

function getNegativeTopics(stories: Story[]): Set<string> {
  return new Set(
    stories
      .filter((story) =>
        story.feedback.some((feedback) =>
          ["downvote", "not-interesting", "fact-questionable"].includes(
            feedback.kind
          )
        )
      )
      .map((story) => story.topic.trim().toLowerCase())
  );
}

export function inferTopicTags(topic: string, seedTags: string[] = []): string[] {
  const normalized = topic.trim().toLowerCase();
  const matched = TOPIC_TAG_KEYWORDS.filter(({ keywords }) =>
    keywords.some((keyword) => normalized.includes(keyword.toLowerCase()))
  ).map(({ label }) => label);

  return Array.from(new Set([...seedTags, ...matched])).slice(0, 5);
}

export function buildDailyCuriosity(options: DailyCuriosityOptions): DailyCuriosity {
  const now = options.date ?? new Date();
  const dateKey = now.toISOString().slice(0, 10);
  const month = now.getMonth();
  const season = getSeason(month);
  const recentTopics = getRecentTopicSet(options.journal, now);
  const tagWeights = getInterestWeights(options.journal, options.stories);
  const negativeTopics = getNegativeTopics(options.stories);
  const dailySalt = hashText(dateKey);

  const scored = buildTopicPool(options.language, options.submissions)
    .map((topic) => {
      const seed = CURATED_TOPIC_SEEDS.find((candidate) => candidate.id === topic.id);
      let score = 10;

      for (const tag of topic.tags) {
        score += tagWeights.get(tag) ?? 0;
      }

      if (seed?.seasons?.includes(season)) {
        score += 4;
      }

      if (seed?.months?.includes(month + 1)) {
        score += 2;
      }

      if (recentTopics.has(topic.topic.trim().toLowerCase())) {
        score -= 10;
      }

      if (negativeTopics.has(topic.topic.trim().toLowerCase())) {
        score -= 6;
      }

      const tieBreaker = hashText(topic.id) + dailySalt;
      return {
        ...topic,
        score,
        tieBreaker,
      };
    });

  const ranked = scored
    .sort((left, right) => {
      if (options.salt) {
        return hashText(`${left.id}:${options.salt}`) - hashText(`${right.id}:${options.salt}`);
      }
      if (right.score !== left.score) {
        return right.score - left.score;
      }
      return left.tieBreaker - right.tieBreaker;
    })
    .slice(0, 3)
    .map(({ score: _score, tieBreaker: _tieBreaker, ...topic }) => topic);

  const topics = ranked.length > 0 ? ranked : buildTopicPool(options.language).slice(0, 3);
  const primaryTopicId = topics[0]?.id ?? "daily-fallback";

  return {
    id: options.salt
      ? `${dateKey}:${options.language}:${options.salt}`
      : `${dateKey}:${options.language}`,
    date: dateKey,
    language: options.language,
    primaryTopicId,
    topics,
    seenTopicIds: [],
    generatedAt: now.toISOString(),
  };
}

export function summarizeInterestProfile(
  journal: CuriosityJournalEntry[],
  stories: Story[]
): InterestProfileSnapshot {
  const tagCounts = new Map<string, number>();
  const layerCounts = new Map<number, number>();
  const styleCounts = new Map<string, number>();
  const languageCounts = new Map<StoryLanguageCode, number>();

  for (const entry of journal) {
    for (const tag of entry.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }

  for (const story of stories) {
    layerCounts.set(
      story.currentLayer,
      (layerCounts.get(story.currentLayer) ?? 0) + 1
    );
    styleCounts.set(
      story.narrativeStyleName ?? story.narrativeStyle,
      (styleCounts.get(story.narrativeStyleName ?? story.narrativeStyle) ?? 0) + 1
    );
    languageCounts.set(
      story.language,
      (languageCounts.get(story.language) ?? 0) + 1
    );
  }

  const now = Date.now();
  const recent = journal.filter(
    (entry) => now - new Date(entry.createdAt).getTime() <= 7 * 24 * 60 * 60 * 1000
  );
  const previous = journal.filter((entry) => {
    const age = now - new Date(entry.createdAt).getTime();
    return age > 7 * 24 * 60 * 60 * 1000 && age <= 30 * 24 * 60 * 60 * 1000;
  });
  const previousTags = new Set(previous.flatMap((entry) => entry.tags));
  const recentInterestShift = Array.from(
    new Set(
      recent.flatMap((entry) => entry.tags).filter((tag) => !previousTags.has(tag))
    )
  ).slice(0, 3);

  return {
    topTags: Array.from(tagCounts.entries())
      .sort((left, right) => right[1] - left[1])
      .slice(0, 5)
      .map(([label, count]) => ({ label, count })),
    topLayers: Array.from(layerCounts.entries())
      .sort((left, right) => right[1] - left[1])
      .slice(0, 3)
      .map(([level, count]) => ({ level, count })),
    topNarrativeStyles: Array.from(styleCounts.entries())
      .sort((left, right) => right[1] - left[1])
      .slice(0, 3)
      .map(([style, count]) => ({ style, count })),
    topStoryLanguages: Array.from(languageCounts.entries())
      .sort((left, right) => right[1] - left[1])
      .slice(0, 3)
      .map(([language, count]) => ({ language, count })),
    recentInterestShift,
  };
}
