import { NextResponse } from "next/server";
import { getSharedStoryRecord } from "@/lib/server/shareStore";
import {
  recordGooseHubEvent,
  verifyGooseHubEventSession,
} from "@/lib/server/goosehubAnalyticsStore";
import { isRegistryVisibleShare } from "@/lib/services/goosehubRegistry";
import type { GooseHubAnalyticsEvent } from "@/types";

export const dynamic = "force-dynamic";

const EVENTS: GooseHubAnalyticsEvent[] = ["read", "complete", "save", "share"];

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    event?: GooseHubAnalyticsEvent;
    shareId?: string;
    token?: string;
  };

  if (!body.shareId || !body.event || !EVENTS.includes(body.event)) {
    return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  }

  const share = await getSharedStoryRecord(body.shareId);
  if (!share || !isRegistryVisibleShare(share)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (
    !(await verifyGooseHubEventSession(body.shareId, body.event, body.token))
  ) {
    return NextResponse.json({ error: "Invalid event session" }, { status: 403 });
  }

  const stats = await recordGooseHubEvent(body.shareId, body.event);
  return NextResponse.json({ stats });
}
