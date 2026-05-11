import { describe, expect, it } from "vitest";
import {
  createGooseHubEventSession,
  recordGooseHubEvent,
  verifyGooseHubEventSession,
  listGooseHubStats,
} from "@/lib/server/goosehubAnalyticsStore";

describe("goosehub analytics store", () => {
  it("creates one-use event session tokens per share and event", async () => {
    const shareId = `analytics-session-${Date.now()}`;
    const token = await createGooseHubEventSession(shareId);

    await expect(
      verifyGooseHubEventSession("share-2", "read", token)
    ).resolves.toBe(false);
    await expect(
      verifyGooseHubEventSession(shareId, "read", token)
    ).resolves.toBe(true);
    await expect(
      verifyGooseHubEventSession(shareId, "read", token)
    ).resolves.toBe(false);
    await expect(
      verifyGooseHubEventSession(shareId, "complete", token)
    ).resolves.toBe(true);
  });

  it("records aggregate stats after session verification", async () => {
    const shareId = `analytics-record-${Date.now()}`;
    const token = await createGooseHubEventSession(shareId);
    const allowed = await verifyGooseHubEventSession(shareId, "save", token);

    expect(allowed).toBe(true);
    await recordGooseHubEvent(shareId, "save");

    expect((await listGooseHubStats())[shareId]).toMatchObject({ saves: 1 });
  });
});
