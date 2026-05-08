import { v4 as uuid } from "uuid";
import { CURATED_TOPIC_SEEDS } from "@/constants";
import { inferTopicTags } from "@/lib/services/dailyCuriosity";
import { collectVFormationGraphTopics } from "@/lib/services/deepExploration";
import type {
  CuriosityJournalEntry,
  KnowledgeEdge,
  KnowledgeEdgeType,
  KnowledgeGraphSnapshot,
  KnowledgeGraphViewMode,
  KnowledgeNode,
  LearningPath,
  LearningPathStep,
  Story,
  StoryLanguageCode,
} from "@/types";

interface BuildKnowledgeGraphOptions {
  stories: Story[];
  journal: CuriosityJournalEntry[];
  viewMode?: KnowledgeGraphViewMode;
  focusStoryId?: string;
  focusTag?: string;
  now?: Date;
}

interface GenerateLearningPathOptions {
  goal: string;
  stories: Story[];
  journal: CuriosityJournalEntry[];
  language: StoryLanguageCode;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

function topicNodeId(topic: string): string {
  return `topic:${normalizeText(topic)}`;
}

function tagNodeId(tag: string): string {
  return `tag:${normalizeText(tag)}`;
}

function storyNodeId(storyId: string): string {
  return `story:${storyId}`;
}

function getStorySummary(story: Story): string {
  return (story.layers[0]?.content ?? story.title).slice(0, 160);
}

function filterStories({
  stories,
  viewMode,
  focusStoryId,
  focusTag,
  now,
}: Required<Pick<BuildKnowledgeGraphOptions, "stories">> &
  Pick<BuildKnowledgeGraphOptions, "viewMode" | "focusStoryId" | "focusTag"> & {
    now: Date;
  }): Story[] {
  if (viewMode === "current-story" && focusStoryId) {
    const relatedIds = new Set<string>();
    let cursor = stories.find((entry) => entry.id === focusStoryId);
    while (cursor) {
      relatedIds.add(cursor.id);
      cursor = cursor.parentStoryId
        ? stories.find((entry) => entry.id === cursor?.parentStoryId)
        : undefined;
    }

    return stories.filter(
      (story) =>
        relatedIds.has(story.id) ||
        story.parentStoryId === focusStoryId ||
        story.id === focusStoryId
    );
  }

  if (viewMode === "tag" && focusTag) {
    return stories.filter((story) => story.tags.includes(focusTag));
  }

  if (viewMode === "7d" || viewMode === "30d") {
    const days = viewMode === "7d" ? 7 : 30;
    const cutoff = now.getTime() - days * DAY_MS;
    return stories.filter((story) => {
      const createdAt = new Date(story.createdAt).getTime();
      return createdAt >= cutoff;
    });
  }

  return stories;
}

function upsertNode(
  nodeMap: Map<string, KnowledgeNode>,
  node: KnowledgeNode
): void {
  const existing = nodeMap.get(node.id);
  if (!existing) {
    nodeMap.set(node.id, node);
    return;
  }

  existing.weight += node.weight;
  existing.storyIds = Array.from(new Set([...existing.storyIds, ...node.storyIds]));
  existing.updatedAt = node.updatedAt;
  if (!existing.summary && node.summary) {
    existing.summary = node.summary;
  }
}

function upsertEdge(
  edgeMap: Map<string, KnowledgeEdge>,
  source: string,
  target: string,
  type: KnowledgeEdgeType,
  createdAt: string,
  weight = 1
): void {
  const normalizedPair = [source, target].sort().join("::");
  const id = `${type}:${normalizedPair}`;
  const existing = edgeMap.get(id);
  if (!existing) {
    edgeMap.set(id, {
      id,
      source,
      target,
      type,
      weight,
      createdAt,
    });
    return;
  }

  existing.weight += weight;
}

function getLongestPathIds(stories: Story[]): string[] {
  const byId = new Map(stories.map((story) => [story.id, story]));
  const memo = new Map<string, string[]>();

  const walk = (story: Story): string[] => {
    if (memo.has(story.id)) {
      return memo.get(story.id)!;
    }

    if (!story.parentStoryId || !byId.has(story.parentStoryId)) {
      const chain = [story.id];
      memo.set(story.id, chain);
      return chain;
    }

    const chain = [...walk(byId.get(story.parentStoryId)!), story.id];
    memo.set(story.id, chain);
    return chain;
  };

  return stories.reduce<string[]>((best, story) => {
    const chain = walk(story);
    return chain.length > best.length ? chain : best;
  }, []);
}

export function buildKnowledgeGraph(
  options: BuildKnowledgeGraphOptions
): KnowledgeGraphSnapshot {
  const now = options.now ?? new Date();
  const stories = filterStories({
    stories: options.stories,
    viewMode: options.viewMode,
    focusStoryId: options.focusStoryId,
    focusTag: options.focusTag,
    now,
  });
  const journalByStoryId = new Map(
    options.journal.map((entry) => [entry.storyId, entry])
  );
  const nodeMap = new Map<string, KnowledgeNode>();
  const edgeMap = new Map<string, KnowledgeEdge>();

  for (const story of stories) {
    const createdAt = story.createdAt;
    const updatedAt = story.lastReadAt ?? story.createdAt;
    const journalEntry = journalByStoryId.get(story.id);
    const tagSource = journalEntry?.tags.length ? journalEntry.tags : story.tags;
    const storyId = storyNodeId(story.id);
    const primaryTopicId = topicNodeId(story.topic);

    upsertNode(nodeMap, {
      id: storyId,
      type: "story",
      label: story.title,
      weight: story.isFavorited ? 4 : 3,
      storyIds: [story.id],
      createdAt,
      updatedAt,
      summary: getStorySummary(story),
    });

    upsertNode(nodeMap, {
      id: primaryTopicId,
      type: "topic",
      label: story.topic,
      weight: 3,
      storyIds: [story.id],
      createdAt,
      updatedAt,
      summary: journalEntry?.summary,
    });
    upsertEdge(edgeMap, storyId, primaryTopicId, "manual-related", createdAt);

    for (const tag of tagSource) {
      const tagId = tagNodeId(tag);
      upsertNode(nodeMap, {
        id: tagId,
        type: "tag",
        label: tag,
        weight: 1,
        storyIds: [story.id],
        createdAt,
        updatedAt,
      });
      upsertEdge(edgeMap, storyId, tagId, "same-tag", createdAt);
    }

    if (story.parentStoryId) {
      upsertEdge(
        edgeMap,
        storyId,
        storyNodeId(story.parentStoryId),
        story.sourceType === "curiosity-link" ? "curiosity-link" : "same-source",
        createdAt,
        2
      );
    }

    if (story.sourceUrl) {
      for (const peer of stories) {
        if (peer.id === story.id || peer.sourceUrl !== story.sourceUrl) {
          continue;
        }
        upsertEdge(
          edgeMap,
          storyId,
          storyNodeId(peer.id),
          "same-source",
          createdAt
        );
      }
    }

    for (const link of story.curiosityLinks) {
      const targetId = topicNodeId(link.toTopic);
      upsertNode(nodeMap, {
        id: targetId,
        type: "topic",
        label: link.toTopic,
        weight: 1,
        storyIds: [story.id],
        createdAt,
        updatedAt,
        summary: link.linkText,
      });
      upsertEdge(edgeMap, storyId, targetId, "curiosity-link", createdAt);
    }

    const deepTopics = collectVFormationGraphTopics(story);
    for (const topic of deepTopics) {
      upsertNode(nodeMap, {
        id: topic.id,
        type: "topic",
        label: topic.label,
        weight: 1,
        storyIds: [story.id],
        createdAt,
        updatedAt,
      });
      upsertEdge(
        edgeMap,
        topic.parentId ?? storyId,
        topic.id,
        "manual-related",
        createdAt
      );
    }
  }

  const nodes = Array.from(nodeMap.values()).sort(
    (left, right) => right.weight - left.weight
  );
  const edges = Array.from(edgeMap.values()).sort(
    (left, right) => right.weight - left.weight
  );

  return {
    id: `graph:${options.viewMode ?? "all"}:${options.focusStoryId ?? options.focusTag ?? "root"}`,
    viewMode: options.viewMode ?? "all",
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    nodeCount: nodes.length,
    edgeCount: edges.length,
    focusStoryId: options.focusStoryId,
    focusTag: options.focusTag,
    nodes,
    edges,
  };
}

export function getLongestExplorationPath(
  stories: Story[]
): Array<{ storyId: string; title: string; topic: string }> {
  const chain = getLongestPathIds(stories);
  const byId = new Map(stories.map((story) => [story.id, story]));

  return chain
    .map((storyId) => byId.get(storyId))
    .filter((story): story is Story => Boolean(story))
    .map((story) => ({
      storyId: story.id,
      title: story.title,
      topic: story.topic,
    }));
}

export function buildStoryExplorationPath(
  storyId: string,
  stories: Story[]
): Array<{ storyId: string; title: string; topic: string }> {
  const byId = new Map(stories.map((story) => [story.id, story]));
  const path: Array<{ storyId: string; title: string; topic: string }> = [];
  let cursor = byId.get(storyId);

  while (cursor) {
    path.unshift({
      storyId: cursor.id,
      title: cursor.title,
      topic: cursor.topic,
    });
    cursor = cursor.parentStoryId ? byId.get(cursor.parentStoryId) : undefined;
  }

  return path;
}

function buildStepNote(
  index: number,
  goal: string,
  language: StoryLanguageCode
): string {
  const notes = language.startsWith("zh")
    ? [
        `先建立 ${goal} 的直觉入口，知道这件事到底在回答什么问题。`,
        "补上核心机制，理解它为什么会这样运作。",
        "把关键概念拆开，建立能继续深入的中间层。",
        "把抽象概念连回现实场景，看到它怎么影响真实世界。",
        "最后留出一个开放问题，帮助你决定下一条好奇分支。",
      ]
    : [
        `Start with an intuitive entry point for ${goal} and clarify the question it answers.`,
        "Add the core mechanism so the system feels explainable instead of magical.",
        "Break the topic into key concepts you can build on next.",
        "Reconnect the abstract ideas to real-world cases and consequences.",
        "End with an open question that naturally leads into the next branch.",
      ];

  return notes[index] ?? notes[notes.length - 1];
}

function findRelevantTopics(
  goal: string,
  stories: Story[],
  journal: CuriosityJournalEntry[],
  language: StoryLanguageCode
): string[] {
  const inferredTags = inferTopicTags(goal);
  const candidates = new Set<string>();

  for (const story of stories) {
    if (
      story.tags.some((tag) => inferredTags.includes(tag)) ||
      normalizeText(story.topic).includes(normalizeText(goal))
    ) {
      candidates.add(story.topic);
    }
  }

  for (const entry of journal) {
    if (
      entry.tags.some((tag) => inferredTags.includes(tag)) ||
      normalizeText(entry.topic).includes(normalizeText(goal))
    ) {
      candidates.add(entry.topic);
    }
  }

  const uiLanguage = language.startsWith("zh") ? "zh" : "en";
  for (const seed of CURATED_TOPIC_SEEDS) {
    if (seed.tags.some((tag) => inferredTags.includes(tag))) {
      candidates.add(seed.topic[uiLanguage]);
    }
  }

  return Array.from(candidates);
}

function matchStoryForTopic(topic: string, stories: Story[]): Story | undefined {
  const normalized = normalizeText(topic);
  return stories.find((story) => normalizeText(story.topic) === normalized);
}

export function generateLearningPath(
  options: GenerateLearningPathOptions
): LearningPath {
  const now = new Date().toISOString();
  const relatedTopics = findRelevantTopics(
    options.goal,
    options.stories,
    options.journal,
    options.language
  );
  const inferredTags = inferTopicTags(options.goal);
  const fallbackTopics =
    options.language.startsWith("zh")
      ? [
          `${options.goal} 到底在解决什么问题？`,
          `${options.goal} 的核心机制是怎么运作的？`,
          `${options.goal} 需要先理解哪些关键概念？`,
          `${options.goal} 在现实世界里有哪些典型应用？`,
          `${options.goal} 下一步最值得继续追问什么？`,
        ]
      : [
          `What problem is ${options.goal} really solving?`,
          `How does ${options.goal} actually work under the hood?`,
          `Which core concepts unlock ${options.goal}?`,
          `Where does ${options.goal} show up in the real world?`,
          `What is the best next question after ${options.goal}?`,
        ];

  const topics = [...relatedTopics, ...fallbackTopics].slice(0, 5);
  const steps: LearningPathStep[] = topics.map((topic, index) => {
    const matchedStory = matchStoryForTopic(topic, options.stories);
    return {
      id: uuid(),
      topic,
      note: buildStepNote(index, options.goal, options.language),
      tags: inferTopicTags(topic, inferredTags),
      storyId: matchedStory?.id,
      generated: Boolean(matchedStory),
    };
  });

  return {
    id: uuid(),
    goal: options.goal.trim(),
    createdAt: now,
    updatedAt: now,
    steps,
    sourceStoryIds: steps.flatMap((step) => (step.storyId ? [step.storyId] : [])),
    sourceTags: inferredTags,
  };
}

export function exportLearningPathToMarkdown(path: LearningPath): string {
  const lines = [
    `# ${path.goal}`,
    "",
    `Created: ${path.createdAt}`,
    "",
    "## Steps",
    "",
  ];

  path.steps.forEach((step, index) => {
    lines.push(`${index + 1}. ${step.topic}`);
    lines.push(`   - ${step.note}`);
    if (step.tags.length > 0) {
      lines.push(`   - Tags: ${step.tags.join(", ")}`);
    }
    lines.push(
      `   - Story: ${step.generated ? "Already generated" : "Generate on demand"}`
    );
  });

  return `${lines.join("\n")}\n`;
}

export function exportExplorationPathToMarkdown(
  title: string,
  path: Array<{ storyId: string; title: string; topic: string }>
): string {
  const lines = [`# ${title}`, "", "## Route", ""];

  path.forEach((step, index) => {
    lines.push(`${index + 1}. ${step.topic}`);
    lines.push(`   - Story: ${step.title}`);
  });

  return `${lines.join("\n")}\n`;
}
