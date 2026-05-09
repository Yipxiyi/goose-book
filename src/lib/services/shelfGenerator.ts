import type { Story, StoryShelf } from "@/types";

const FALLBACK_SHELVES = [
  {
    id: "system-strange-science",
    title: "Strange Science Shelf",
    visualTheme: "sci-fi",
    keywords: ["science", "physics", "biology", "技术", "科学", "宇宙", "生命"],
  },
  {
    id: "system-history",
    title: "Forgotten History Shelf",
    visualTheme: "vintage",
    keywords: ["history", "war", "empire", "历史", "战争", "王朝", "古代"],
  },
  {
    id: "system-philosophy",
    title: "Philosophy Shelf",
    visualTheme: "eastern",
    keywords: ["philosophy", "mind", "ethics", "哲学", "意识", "意义"],
  },
  {
    id: "system-worlds",
    title: "Worlds & Wonder Shelf",
    visualTheme: "playful",
    keywords: ["world", "animal", "nature", "世界", "动物", "自然", "奇怪"],
  },
];

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function getStoryText(story: Story): string {
  return normalize([story.topic, story.title, story.tags.join(" ")].join(" "));
}

function titleFromTag(tag: string): string {
  const clean = tag.trim();
  if (!clean) {
    return "Curiosity Shelf";
  }

  return `${clean
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ")} Shelf`;
}

export function generateStoryShelves(stories: Story[]): StoryShelf[] {
  const now = new Date().toISOString();
  const assignedStoryIds = new Set<string>();
  const shelves: StoryShelf[] = FALLBACK_SHELVES.map((shelf) => {
    const storyIds = stories
      .filter((story) => {
        const text = getStoryText(story);
        return shelf.keywords.some((keyword) => text.includes(normalize(keyword)));
      })
      .map((story) => story.id);

    storyIds.forEach((storyId) => assignedStoryIds.add(storyId));

    return {
      id: shelf.id,
      title: shelf.title,
      description: "Goose grouped these stories from nearby themes.",
      storyIds,
      generatedBy: "system" as const,
      visualTheme: shelf.visualTheme,
      updatedAt: now,
    };
  }).filter((shelf) => shelf.storyIds.length > 0);

  const tagGroups = new Map<string, string[]>();
  for (const story of stories) {
    for (const tag of story.tags.slice(0, 3)) {
      const key = normalize(tag);
      if (!key || assignedStoryIds.has(story.id)) {
        continue;
      }
      tagGroups.set(key, [...(tagGroups.get(key) ?? []), story.id]);
    }
  }

  for (const [tag, storyIds] of tagGroups) {
    if (storyIds.length < 2) {
      continue;
    }
    shelves.push({
      id: `system-tag-${tag.replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")}`,
      title: titleFromTag(tag),
      description: "A small shelf grown from repeated curiosity tags.",
      storyIds: Array.from(new Set(storyIds)),
      generatedBy: "system",
      visualTheme: "collection",
      updatedAt: now,
    });
  }

  const unshelved = stories
    .filter((story) => !shelves.some((shelf) => shelf.storyIds.includes(story.id)))
    .slice(0, 12)
    .map((story) => story.id);

  if (unshelved.length > 0) {
    shelves.push({
      id: "system-drifting",
      title: "Drifting Stories Shelf",
      description: "Loose stories waiting to become a world of their own.",
      storyIds: unshelved,
      generatedBy: "system",
      visualTheme: "drift",
      updatedAt: now,
    });
  }

  return shelves;
}

export function mergeStoryShelves(
  systemShelves: StoryShelf[],
  userShelves: StoryShelf[]
): StoryShelf[] {
  const merged = new Map<string, StoryShelf>();

  for (const shelf of systemShelves) {
    merged.set(shelf.id, shelf);
  }

  for (const shelf of userShelves) {
    const existing = merged.get(shelf.id);
    if (!existing) {
      merged.set(shelf.id, shelf);
      continue;
    }

    merged.set(shelf.id, {
      ...existing,
      ...shelf,
      storyIds: Array.from(new Set([...existing.storyIds, ...shelf.storyIds])),
      updatedAt:
        shelf.updatedAt > existing.updatedAt
          ? shelf.updatedAt
          : existing.updatedAt,
    });
  }

  return [...merged.values()].filter(
    (shelf) => shelf.storyIds.length > 0 || shelf.generatedBy === "user"
  );
}
