import { NextResponse } from "next/server";
import {
  getSharedStoryRecord,
  isReadableSharedStoryRecord,
  revokeSharedStoryRecord,
} from "@/lib/server/shareStore";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const record = await getSharedStoryRecord(id);

  if (!isReadableSharedStoryRecord(record)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(record);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const record = await revokeSharedStoryRecord(id);

  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(record);
}
