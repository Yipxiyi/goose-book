import { NextResponse } from "next/server";
import { listRegistryEntries } from "@/lib/server/registryStore";
import { searchRegistryEntries } from "@/lib/services/goosehubRegistry";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = url.searchParams.get("q") ?? "";
  const entries = searchRegistryEntries(await listRegistryEntries(), query);

  return NextResponse.json({
    entries,
    total: entries.length,
  });
}
