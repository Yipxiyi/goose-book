import { NextResponse } from "next/server";
import { createSharedStoryRecord } from "@/lib/server/shareStore";
import type { Story } from "@/types";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    sharedLayer: number;
    story: Story;
  };

  const record = await createSharedStoryRecord(body.story, body.sharedLayer);
  return NextResponse.json({
    ...record,
    shareUrl: `/share/${record.id}`,
    ogImageUrl: `/api/shares/${record.id}/og`,
  });
}
