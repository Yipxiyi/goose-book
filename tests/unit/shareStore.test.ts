import { describe, expect, it } from "vitest";
import {
  createSharedStoryRecord,
  getSharedStoryRecord,
  revokeSharedStoryRecord,
} from "@/lib/server/shareStore";
import { listRegistryEntries } from "@/lib/server/registryStore";
import type { Story } from "@/types";

function makeStory(id: string): Story {
  return {
    id,
    createdAt: "2026-05-11T00:00:00.000Z",
    topic: "How do public shelves work?",
    title: "The Public Shelf",
    language: "en",
    layers: [
      {
        id: "layer-1",
        level: 1,
        codeName: "Egg",
        title: "The Public Shelf",
        content: "A public shelf keeps only the label on the spine.",
        readTime: 60,
      },
    ],
    currentLayer: 1,
    narrativeStyle: "story",
    estimatedReadTime: 60,
    tags: [],
    curiosityLinks: [],
    isFavorited: false,
    readProgress: 0,
    sourceReferences: [],
    suggestedLayer: 1,
    feedback: [],
  };
}

describe("share store", () => {
  it("requires the publish-time revoke token and removes registry metadata", async () => {
    const storyId = `story-share-store-${Date.now()}`;
    const { record, revokeToken } = await createSharedStoryRecord({
      story: makeStory(storyId),
      sharedLayer: 1,
      visibility: "public",
      author: { displayName: "Registry Writer" },
    });

    expect(record.revokeTokenHash).toBeTruthy();
    expect(revokeToken).toBeTruthy();
    await expect(revokeSharedStoryRecord(record.id, "wrong")).rejects.toThrow(
      "Unauthorized"
    );
    expect(
      (await listRegistryEntries()).some((entry) => entry.id === record.id)
    ).toBe(true);

    await revokeSharedStoryRecord(record.id, revokeToken);

    expect((await getSharedStoryRecord(record.id))?.revokedAt).toBeTruthy();
    expect(
      (await listRegistryEntries()).some((entry) => entry.id === record.id)
    ).toBe(false);
  });
});
