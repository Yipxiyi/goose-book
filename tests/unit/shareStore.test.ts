import { rm } from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createSharedStoryRecord,
  getSharedStoryRecord,
  revokeSharedStoryRecord,
} from "@/lib/server/shareStore";
import { listRegistryEntries } from "@/lib/server/registryStore";
import type { Story } from "@/types";

const STORE_DIR = path.join(process.cwd(), ".goose-book-data");

function makeStory(): Story {
  return {
    id: "story-share-store",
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
  beforeEach(async () => {
    await rm(STORE_DIR, { force: true, recursive: true });
  });

  afterEach(async () => {
    await rm(STORE_DIR, { force: true, recursive: true });
  });

  it("requires the publish-time revoke token and removes registry metadata", async () => {
    const { record, revokeToken } = await createSharedStoryRecord({
      story: makeStory(),
      sharedLayer: 1,
      visibility: "public",
      author: { displayName: "Registry Writer" },
    });

    expect(record.revokeTokenHash).toBeTruthy();
    expect(revokeToken).toBeTruthy();
    await expect(revokeSharedStoryRecord(record.id, "wrong")).rejects.toThrow(
      "Unauthorized"
    );
    expect(await listRegistryEntries()).toHaveLength(1);

    await revokeSharedStoryRecord(record.id, revokeToken);

    expect((await getSharedStoryRecord(record.id))?.revokedAt).toBeTruthy();
    expect(await listRegistryEntries()).toHaveLength(0);
  });
});
