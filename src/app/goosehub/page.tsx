import { GooseHubDashboard } from "@/components/goosehub/GooseHubDashboard";
import { listGooseHubStats } from "@/lib/server/goosehubAnalyticsStore";
import { listRegistryEntries } from "@/lib/server/registryStore";
import { buildGooseHubDiscovery } from "@/lib/services/goosehubCuration";
import { searchRegistryEntries } from "@/lib/services/goosehubRegistry";
import type { GooseHubRegistryEntry } from "@/types";

export const dynamic = "force-dynamic";

interface GooseHubFilters {
  genre: string;
  language: string;
  tag: string;
}

function normalizeSearchParam(value?: string | string[]): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
}

function normalizePageParam(value?: string | string[]): number {
  const pageValue = Number.parseInt(normalizeSearchParam(value), 10);

  if (Number.isFinite(pageValue) && pageValue > 0) {
    return pageValue;
  }

  return 1;
}

function filterRegistryEntries(
  entries: GooseHubRegistryEntry[],
  filters: GooseHubFilters
): GooseHubRegistryEntry[] {
  return entries.filter((entry) => {
    const matchesGenre = filters.genre
      ? entry.genres.includes(filters.genre)
      : true;
    const matchesTag = filters.tag ? entry.tags.includes(filters.tag) : true;
    const matchesLanguage = filters.language
      ? entry.language === filters.language
      : true;

    return matchesGenre && matchesTag && matchesLanguage;
  });
}

export default async function GooseHubPage(props: {
  searchParams?: Promise<{
    genre?: string | string[];
    language?: string | string[];
    page?: string | string[];
    q?: string | string[];
    tag?: string | string[];
  }>;
}) {
  const searchParams = await props.searchParams;
  const query = normalizeSearchParam(searchParams?.q);
  const filters = {
    genre: normalizeSearchParam(searchParams?.genre),
    language: normalizeSearchParam(searchParams?.language),
    tag: normalizeSearchParam(searchParams?.tag),
  };
  const page = normalizePageParam(searchParams?.page);
  const [registryEntries, statsByShareId] = await Promise.all([
    listRegistryEntries(),
    listGooseHubStats(),
  ]);
  const searchedEntries = searchRegistryEntries(registryEntries, query);
  const entries = filterRegistryEntries(searchedEntries, filters);
  const discovery = buildGooseHubDiscovery(entries, statsByShareId);
  const filterOptions = buildGooseHubDiscovery(searchedEntries, statsByShareId);
  const languageOptions = Array.from(
    new Set(searchedEntries.map((entry) => entry.language))
  ).sort();

  return (
    <GooseHubDashboard
      discovery={discovery}
      entries={entries}
      filterOptions={filterOptions}
      filters={filters}
      languageOptions={languageOptions}
      page={page}
      query={query}
      statsByShareId={statsByShareId}
    />
  );
}
