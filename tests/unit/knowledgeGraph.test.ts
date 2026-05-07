import {
  buildKnowledgeGraph,
  buildStoryExplorationPath,
  generateLearningPath,
  getLongestExplorationPath,
} from "@/lib/services";
import type { CuriosityJournalEntry, Story } from "@/types";

const STORIES: Story[] = [
  {
    id: "s1",
    createdAt: "2026-05-01T00:00:00.000Z",
    topic: "Why does caffeine keep us awake?",
    title: "Caffeine and Sleepiness",
    language: "en",
    layers: [
      {
        id: "l1",
        level: 2,
        codeName: "Gosling",
        title: "Caffeine",
        content: "Caffeine blocks adenosine receptors.",
        readTime: 120,
      },
    ],
    currentLayer: 2,
    narrativeStyle: "story",
    estimatedReadTime: 120,
    tags: ["biology", "brain", "chemistry"],
    curiosityLinks: [
      {
        id: "c1",
        fromStoryId: "s1",
        toTopic: "What is adenosine?",
        linkText: "The next concept behind sleep pressure.",
        relationType: "concept",
      },
    ],
    isFavorited: true,
    readProgress: 1,
    sourceReferences: [],
    sourceType: "manual",
    suggestedLayer: 2,
    feedback: [],
  },
  {
    id: "s2",
    createdAt: "2026-05-02T00:00:00.000Z",
    topic: "What is adenosine?",
    title: "Adenosine Explained",
    language: "en",
    layers: [
      {
        id: "l2",
        level: 3,
        codeName: "Goose",
        title: "Adenosine",
        content: "Adenosine builds up through the day.",
        readTime: 480,
      },
    ],
    currentLayer: 3,
    narrativeStyle: "dictionary",
    estimatedReadTime: 480,
    tags: ["biology", "brain"],
    curiosityLinks: [],
    isFavorited: false,
    readProgress: 0.5,
    sourceReferences: [],
    sourceType: "curiosity-link",
    parentStoryId: "s1",
    suggestedLayer: 3,
    feedback: [],
  },
];

const JOURNAL: CuriosityJournalEntry[] = [
  {
    id: "j1",
    storyId: "s1",
    topic: "Why does caffeine keep us awake?",
    title: "Caffeine and Sleepiness",
    summary: "Caffeine blocks adenosine receptors.",
    tags: ["biology", "brain", "chemistry"],
    layer: "Gosling",
    narrativeStyle: "Story",
    sourceType: "manual",
    createdAt: "2026-05-01T00:00:00.000Z",
    lastReadAt: "2026-05-03T00:00:00.000Z",
  },
  {
    id: "j2",
    storyId: "s2",
    topic: "What is adenosine?",
    title: "Adenosine Explained",
    summary: "Adenosine builds up through the day.",
    tags: ["biology", "brain"],
    layer: "Goose",
    narrativeStyle: "Dictionary",
    sourceType: "curiosity-link",
    parentStoryId: "s1",
    createdAt: "2026-05-02T00:00:00.000Z",
    lastReadAt: "2026-05-04T00:00:00.000Z",
  },
];

describe("knowledge graph", () => {
  it("reconstructs nodes and edges from stories, tags, and curiosity links", () => {
    const snapshot = buildKnowledgeGraph({
      stories: STORIES,
      journal: JOURNAL,
      viewMode: "all",
      now: new Date("2026-05-05T00:00:00.000Z"),
    });

    expect(snapshot.nodes.some((node) => node.id === "story:s1")).toBe(true);
    expect(
      snapshot.nodes.some(
        (node) => node.id === "topic:why does caffeine keep us awake?"
      )
    ).toBe(true);
    expect(snapshot.edges.some((edge) => edge.type === "same-tag")).toBe(true);
    expect(
      snapshot.edges.some((edge) => edge.type === "curiosity-link")
    ).toBe(true);
  });

  it("builds current-story and longest exploration paths", () => {
    const currentPath = buildStoryExplorationPath("s2", STORIES);
    const longestPath = getLongestExplorationPath(STORIES);

    expect(currentPath.map((step) => step.storyId)).toEqual(["s1", "s2"]);
    expect(longestPath.map((step) => step.storyId)).toEqual(["s1", "s2"]);
  });

  it("generates a learning path without requiring all stories up front", () => {
    const learningPath = generateLearningPath({
      goal: "AI fundamentals",
      stories: STORIES,
      journal: JOURNAL,
      language: "en",
    });

    expect(learningPath.steps).toHaveLength(5);
    expect(learningPath.steps.some((step) => step.generated)).toBe(false);
    expect(learningPath.sourceTags.length).toBeGreaterThan(0);
  });
});
