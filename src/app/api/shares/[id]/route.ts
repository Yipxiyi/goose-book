import { NextResponse } from "next/server";
import {
  getSharedStoryRecord,
  isReadableSharedStoryRecord,
  revokeSharedStoryRecord,
} from "@/lib/server/shareStore";
import type { PublicShareRecord } from "@/types";

function toPublicSharePayload(record: PublicShareRecord) {
  const { revokeTokenHash: _revokeTokenHash, ...publicRecord } = record;
  return publicRecord;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const record = await getSharedStoryRecord(id);

  if (!isReadableSharedStoryRecord(record)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(toPublicSharePayload(record));
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as {
    revokeToken?: string;
  };
  let record: PublicShareRecord | null = null;

  try {
    record = await revokeSharedStoryRecord(id, body.revokeToken);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(toPublicSharePayload(record));
}
