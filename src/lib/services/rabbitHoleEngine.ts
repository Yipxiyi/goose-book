import type { Story, StoryShelf } from "@/types";

export interface RabbitHoleRecommendation {
  id: string;
  title: string;
  description: string;
  topic: string;
  storyId?: string;
  reason: string;
}

function sharedCount(left: string[], right: string[]): number {
  const rightSet = new Set(right.map((item) => item.toLowerCase()));
  return left.filter((item) => rightSet.has(item.toLowerCase())).length;
}

export function buildRabbitHoleRecommendations(
  story: Story,
  allStories: Story[],
  shelves: StoryShelf[],
  limit = 4
): RabbitHoleRecommendation[] {
  const recommendations: RabbitHoleRecommendation[] = [];

  for (const link of story.curiosityLinks) {
    recommendations.push({
      id: `link-${link.id}`,
      title: link.toTopic,
      description: link.linkText,
      topic: link.toTopic,
      storyId: link.toStoryId,
      reason: link.relationType || "curiosity-link",
    });
  }

  const shelfStoryIds = shelves
    .filter((shelf) => shelf.storyIds.includes(story.id))
    .flatMap((shelf) => shelf.storyIds);
  for (const candidate of allStories) {
    if (candidate.id === story.id) {
      continue;
    }
    const overlap =
      sharedCount(story.tags, candidate.tags) +
      (candidate.narrativeStyle === story.narrativeStyle ? 1 : 0) +
      (shelfStoryIds.includes(candidate.id) ? 1 : 0);
    if (overlap === 0) {
      continue;
    }
    recommendations.push({
      id: `story-${candidate.id}`,
      title: candidate.title,
      description: candidate.subtitle ?? candidate.topic,
      topic: candidate.topic,
      storyId: candidate.id,
      reason: "nearby-shelf",
    });
  }

  const seen = new Set<string>();
  return recommendations
    .filter((item) => {
      const key = item.storyId ?? item.topic.toLowerCase();
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}
