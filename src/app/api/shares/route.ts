import { NextResponse } from "next/server";
import { createSharedStoryRecord } from "@/lib/server/shareStore";
import type { BookVisibility, PublicAuthorProfile, Story } from "@/types";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    author?: Partial<PublicAuthorProfile>;
    sharedLayer: number;
    story: Story;
    visibility?: BookVisibility;
  };

  try {
    const record = await createSharedStoryRecord({
      story: body.story,
      sharedLayer: body.sharedLayer,
      visibility: body.visibility,
      author: body.author,
    });
    return NextResponse.json({
      ...record,
      shareUrl: `/share/${record.id}`,
      ogImageUrl: `/api/shares/${record.id}/og`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Publish failed." },
      { status: 400 }
    );
  }
}
