import type {
  CuriosityLink,
  Story,
  StoryGraphCacheEntry,
  StoryGraphEdge,
  StoryGraphNode,
  StoryGraphNodeType,
} from "@/types";

function inferNodeType(label: string): StoryGraphNodeType {
  if (/战争|革命|事件|事故|war|revolution|event/i.test(label)) {
    return "event";
  }
  if (/谁|人物|传记|king|queen|scientist|artist|person/i.test(label)) {
    return "person";
  }
  if (/理论|概念|原理|meaning|theory|concept|why|how/i.test(label)) {
    return "concept";
  }
  return "topic";
}

function buildTopicNodeId(topic: string): string {
  return `topic-${topic.trim().toLowerCase().replace(/\s+/g, "-")}`;
}

function linkToEdge(story: Story, link: CuriosityLink): StoryGraphEdge {
  const target = link.toStoryId ?? buildTopicNodeId(link.toTopic);
  return {
    id: `${story.id}-${target}-${link.id}`,
    source: story.id,
    target,
    label: link.relationType || link.linkText,
  };
}

export function buildStoryGraph(
  stories: Story[],
  rootStoryId?: string
): StoryGraphCacheEntry {
  const nodes = new Map<string, StoryGraphNode>();
  const edges: StoryGraphEdge[] = [];

  for (const story of stories) {
    nodes.set(story.id, {
      id: story.id,
      label: story.title,
      type: "story",
      storyId: story.id,
      active: story.id === rootStoryId,
    });

    for (const link of story.curiosityLinks) {
      const targetStory = link.toStoryId
        ? stories.find((candidate) => candidate.id === link.toStoryId)
        : undefined;
      const targetId = targetStory?.id ?? buildTopicNodeId(link.toTopic);
      if (!nodes.has(targetId)) {
        nodes.set(targetId, {
          id: targetId,
          label: targetStory?.title ?? link.toTopic,
          type: targetStory ? "story" : inferNodeType(link.toTopic),
          storyId: targetStory?.id,
          topic: targetStory ? undefined : link.toTopic,
          active: targetStory?.id === rootStoryId,
        });
      }
      edges.push({
        ...linkToEdge(story, link),
        active: story.id === rootStoryId || link.toStoryId === rootStoryId,
      });
    }
  }

  return {
    id: rootStoryId ? `graph-${rootStoryId}` : "graph-universe",
    rootStoryId,
    nodes: [...nodes.values()],
    edges,
    updatedAt: new Date().toISOString(),
  };
}
