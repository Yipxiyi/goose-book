import Link from "next/link";
import { RegistryBookCard } from "@/components/goosehub/RegistryBookCard";
import { RegistrySearch } from "@/components/goosehub/RegistrySearch";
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
  const latestEntries = entries.slice(0, 18);

  return (
    <main className="min-h-screen bg-[#F6F1EE] text-[#2F2B28] dark:bg-gray-950 dark:text-gray-100">
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 rounded-[2rem] border border-[#E8DED8] bg-[#FEFCF9] p-6 shadow-[0_22px_60px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-8">
          <div>
            <p className="font-sans text-sm font-black uppercase tracking-[0.18em] text-[#E89B00]">
              GooseHub Registry
            </p>
            <h1 className="mt-3 max-w-3xl font-serif text-5xl font-bold leading-tight sm:text-6xl">
              Open shelves for public Goose Book editions.
            </h1>
            <p className="mt-5 max-w-2xl font-sans text-base leading-7 text-[#7D746D] dark:text-gray-300">
              Metadata-first discovery for public books. GooseHub indexes title,
              author, tags, language, version, and links to the author-owned
              reading bundle.
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-[#E8DED8] bg-white p-5 dark:border-gray-800 dark:bg-gray-950">
            <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              Registry Rules
            </div>
            <ul className="mt-4 space-y-3 font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
              <li>Stores public metadata, not private drafts.</li>
              <li>Indexes public books only; unlisted links stay off GooseHub.</li>
              <li>Never includes API keys, raw Writer Memory, or workspace notes.</li>
            </ul>
          </div>
        </div>

        <div className="mt-6">
          <RegistrySearch query={query} />
        </div>

        <div className="mt-8 flex items-center justify-between gap-4">
          <div>
            <p className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
              {entries.length} public editions
            </p>
            <p className="mt-1 font-sans text-sm text-[#7D746D] dark:text-gray-400">
              {query ? `Filtered by "${query}"` : "Newest public registry entries"}
            </p>
          </div>
          <Link
            href="/explore"
            className="rounded-full border border-[#E8DED8] bg-white px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
          >
            Create a book
          </Link>
        </div>

        {discovery.trending.length > 0 && (
          <section className="mt-6">
            <div className="mb-3 flex items-end justify-between gap-4">
              <div>
                <p className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
                  Trending Preview
                </p>
                <h2 className="font-serif text-3xl font-bold">
                  Quality signals, not clickbait.
                </h2>
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {discovery.trending.slice(0, 6).map((item) => (
                <RegistryBookCard
                  key={item.entry.id}
                  entry={item.entry}
                  stats={item.stats}
                />
              ))}
            </div>
          </section>
        )}

        {discovery.editorial.length > 0 && (
          <section className="mt-10">
            <p className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              Curated Shelves Preview
            </p>
            <div className="mt-3 grid gap-5 lg:grid-cols-2">
              {discovery.editorial.map((section) => (
                <article
                  key={section.id}
                  className="rounded-[1.75rem] border border-[#E8DED8] bg-white p-5 shadow-[0_14px_34px_rgba(47,43,40,0.06)] dark:border-gray-800 dark:bg-gray-900"
                >
                  <h2 className="font-serif text-2xl font-bold">
                    {section.title}
                  </h2>
                  <p className="mt-2 font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
                    {section.description}
                  </p>
                  <div className="mt-4 space-y-3">
                    {section.entries.slice(0, 4).map((item) => (
                      <Link
                        key={item.entry.id}
                        href={item.entry.shareUrl}
                        className="block rounded-2xl bg-[#F6F1EE] px-4 py-3 font-sans text-sm font-black text-[#2F2B28] hover:bg-[#FFF5D6] dark:bg-gray-800 dark:text-gray-100"
                      >
                        {item.entry.title}
                      </Link>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {latestEntries.length > 0 ? (
          <section className="mt-10">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
                  New
                </p>
                <h2 className="font-serif text-3xl font-bold">
                  Fresh from the public shelf.
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {discovery.themes.slice(0, 6).map((theme) => (
                  <Link
                    key={theme.label}
                    href={`/goosehub?q=${encodeURIComponent(theme.label)}`}
                    className="rounded-full bg-white px-3 py-1 font-sans text-xs font-black text-[#7D746D] dark:bg-gray-900 dark:text-gray-300"
                  >
                    {theme.label} · {theme.count}
                  </Link>
                ))}
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {latestEntries.map((entry) => (
                <RegistryBookCard
                  key={entry.id}
                  entry={entry}
                  stats={statsByShareId[entry.shareId]}
                />
              ))}
            </div>
          </section>
        ) : (
          <section className="mt-5 rounded-[1.75rem] border border-dashed border-[#D8CBC2] bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
            <h2 className="font-serif text-3xl font-bold">
              No public editions yet
            </h2>
            <p className="mx-auto mt-3 max-w-xl font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
              Publish a story with Public visibility to add metadata to
              GooseHub. Unlisted reading links remain private-by-link.
            </p>
          </section>
        )}
      </section>
    </main>
  );
}
