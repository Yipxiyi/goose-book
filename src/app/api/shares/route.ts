import { NextResponse } from "next/server";
import { createSharedStoryRecord } from "@/lib/server/shareStore";
import type {
  BookVisibility,
  PublicAuthorProfile,
  RemixAttribution,
  RemixPermission,
  SharedUniverseMetadata,
  Story,
} from "@/types";

function toPublicSharePayload(record: Awaited<ReturnType<typeof createSharedStoryRecord>>["record"]) {
  const { revokeTokenHash: _revokeTokenHash, ...publicRecord } = record;
  return publicRecord;
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    author?: Partial<PublicAuthorProfile>;
    remixAttribution?: RemixAttribution;
    remixPermission?: RemixPermission;
    sharedLayer: number;
    sharedUniverse?: Partial<SharedUniverseMetadata>;
    story: Story;
    visibility?: BookVisibility;
  };

  try {
    const { record, revokeToken } = await createSharedStoryRecord({
      story: body.story,
      sharedLayer: body.sharedLayer,
      visibility: body.visibility,
      author: body.author,
      remixPermission: body.remixPermission,
      remixAttribution: body.remixAttribution,
      sharedUniverse: body.sharedUniverse,
    });
    return NextResponse.json({
      ...toPublicSharePayload(record),
      revokeToken,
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
