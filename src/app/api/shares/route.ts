import { NextResponse } from "next/server";
import { checkRateLimit, readJsonBody } from "@/lib/server/requestGuards";
import { createSharedStoryRecord } from "@/lib/server/shareStore";
import type {
  BookVisibility,
  PublicAuthorProfile,
  RemixAttribution,
  RemixPermission,
  SharedUniverseMetadata,
  Story,
} from "@/types";

const SHARE_BODY_LIMIT_BYTES = 1024 * 1024;

function toPublicSharePayload(record: Awaited<ReturnType<typeof createSharedStoryRecord>>["record"]) {
  const { revokeTokenHash: _revokeTokenHash, ...publicRecord } = record;
  return publicRecord;
}

export async function POST(request: Request) {
  const rateLimited = await checkRateLimit({
    limit: 20,
    request,
    scope: "shares",
    windowSeconds: 60 * 60,
  });
  if (rateLimited) {
    return rateLimited;
  }

  try {
    const body = await readJsonBody<{
      author?: Partial<PublicAuthorProfile>;
      remixAttribution?: RemixAttribution;
      remixPermission?: RemixPermission;
      sharedLayer: number;
      sharedUniverse?: Partial<SharedUniverseMetadata>;
      story: Story;
      visibility?: BookVisibility;
    }>(request, SHARE_BODY_LIMIT_BYTES);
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
