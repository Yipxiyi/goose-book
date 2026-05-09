import { buildDailyCuriosity, summarizeInterestProfile } from "@/lib/services";
import type { CuriosityJournalEntry, Story } from "@/types";

const JOURNAL: CuriosityJournalEntry[] = [
  {
    id: "j1",
    storyId: "s1",
    topic: "Why do migratory birds stay on course?",
    title: "Bird Navigation",
    summary: "How migration works.",
    tags: ["biology", "navigation", "nature"],
    layer: "Goose",
    narrativeStyle: "Story",
    sourceType: "daily",
    createdAt: "2026-05-01T00:00:00.000Z",
    lastReadAt: "2026-05-01T00:00:00.000Z",
  },
];

const STORIES: Story[] = [
  {
    id: "s1",
    createdAt: "2026-05-01T00:00:00.000Z",
    topic: "Why do migratory birds stay on course?",
    title: "Bird Navigation",
    language: "en",
    layers: [],
    currentLayer: 3,
    narrativeStyle: "story",
    estimatedReadTime: 480,
    tags: ["biology", "navigation", "nature"],
    curiosityLinks: [],
    isFavorited: true,
    readProgress: 1,
    sourceReferences: [],
    suggestedLayer: 3,
    feedback: [],
  },
];

describe("daily curiosity", () => {
  it("builds three stable candidates and favors aligned interests", () => {
    const result = buildDailyCuriosity({
      date: new Date("2026-05-07T00:00:00.000Z"),
      journal: JOURNAL,
      language: "en",
      stories: STORIES,
    });

    expect(result.topics).toHaveLength(3);
    expect(result.primaryTopicId).toBe(result.topics[0]?.id);
    expect(result.topics.some((topic) => topic.tags.includes("nature"))).toBe(true);
  });

  it("uses salt to produce a different refresh trio", () => {
    const first = buildDailyCuriosity({
      date: new Date("2026-05-07T00:00:00.000Z"),
      journal: JOURNAL,
      language: "en",
      salt: "refresh-a",
      stories: STORIES,
    });
    const second = buildDailyCuriosity({
      date: new Date("2026-05-07T00:00:00.000Z"),
      journal: JOURNAL,
      language: "en",
      salt: "refresh-b",
      stories: STORIES,
    });

    expect(first.topics.map((topic) => topic.id)).not.toEqual(
      second.topics.map((topic) => topic.id)
    );
  });

  it("summarizes the interest profile from journal and stories", () => {
    const profile = summarizeInterestProfile(JOURNAL, STORIES);

    expect(profile.topTags[0]?.label).toBe("biology");
    expect(profile.topLayers[0]?.level).toBe(3);
    expect(profile.topStoryLanguages[0]?.language).toBe("en");
  });
});
