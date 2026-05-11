import { NextResponse } from "next/server";
import { listGooseHubStats } from "@/lib/server/goosehubAnalyticsStore";
import { listRegistryEntries } from "@/lib/server/registryStore";
import { buildGooseHubDiscovery } from "@/lib/services/goosehubCuration";
import { searchRegistryEntries } from "@/lib/services/goosehubRegistry";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = url.searchParams.get("q") ?? "";
  const [registryEntries, statsByShareId] = await Promise.all([
    listRegistryEntries(),
    listGooseHubStats(),
  ]);
  const entries = searchRegistryEntries(registryEntries, query);

  return NextResponse.json({
    discovery: buildGooseHubDiscovery(entries, statsByShareId),
    entries,
    total: entries.length,
  });
}
