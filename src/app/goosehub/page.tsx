import Link from "next/link";
import { RegistryBookCard } from "@/components/goosehub/RegistryBookCard";
import { RegistrySearch } from "@/components/goosehub/RegistrySearch";
import { listRegistryEntries } from "@/lib/server/registryStore";
import { searchRegistryEntries } from "@/lib/services/goosehubRegistry";

export const dynamic = "force-dynamic";

export default async function GooseHubPage(props: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const searchParams = await props.searchParams;
  const query = searchParams?.q ?? "";
  const entries = searchRegistryEntries(await listRegistryEntries(), query);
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

        {latestEntries.length > 0 ? (
          <section className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {latestEntries.map((entry) => (
              <RegistryBookCard key={entry.id} entry={entry} />
            ))}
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
