import { GooseHubDashboard } from "@/components/goosehub/GooseHubDashboard";
import { listGooseHubStats } from "@/lib/server/goosehubAnalyticsStore";
import { listRegistryEntries } from "@/lib/server/registryStore";
import { buildGooseHubDiscovery } from "@/lib/services/goosehubCuration";
import { searchRegistryEntries } from "@/lib/services/goosehubRegistry";

export const dynamic = "force-dynamic";

export default async function GooseHubPage(props: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const searchParams = await props.searchParams;
  const query = searchParams?.q ?? "";
  const [registryEntries, statsByShareId] = await Promise.all([
    listRegistryEntries(),
    listGooseHubStats(),
  ]);
  const entries = searchRegistryEntries(registryEntries, query);
  const discovery = buildGooseHubDiscovery(entries, statsByShareId);

  return (
    <GooseHubDashboard
      discovery={discovery}
      entries={entries}
      query={query}
      statsByShareId={statsByShareId}
    />
  );
}
