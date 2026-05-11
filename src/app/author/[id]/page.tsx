import Link from "next/link";
import { RegistryBookCard } from "@/components/goosehub/RegistryBookCard";
import { listRegistryEntries } from "@/lib/server/registryStore";

export const dynamic = "force-dynamic";

export default async function AuthorPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const entries = (await listRegistryEntries())
    .filter((entry) => entry.author.id === id)
    .sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));
  const author = entries[0]?.author;

  if (!author) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-3xl flex-col justify-center px-4 py-16">
        <section className="rounded-[1.75rem] border border-[#E8DED8] bg-white p-8">
          <div className="font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
            GooseHub
          </div>
          <h1 className="mt-3 font-serif text-4xl font-bold text-[#2F2B28]">
            Author not found
          </h1>
          <p className="mt-4 font-sans text-sm leading-6 text-[#7D746D]">
            This author has no public registry entries.
          </p>
          <Link
            href="/goosehub"
            className="mt-6 inline-flex rounded-full bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28]"
          >
            Open GooseHub
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F6F1EE] text-[#2F2B28] dark:bg-gray-950 dark:text-gray-100">
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-[2rem] border border-[#E8DED8] bg-white p-6 shadow-[0_18px_48px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900">
          <p className="font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
            GooseHub Author
          </p>
          <h1 className="mt-3 font-serif text-5xl font-bold leading-tight">
            {author.displayName}
          </h1>
          {author.bio && (
            <p className="mt-4 max-w-2xl font-sans text-base leading-7 text-[#7D746D] dark:text-gray-300">
              {author.bio}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {author.themes.map((theme) => (
              <span
                key={theme}
                className="rounded-full bg-[#FFF5D6] px-3 py-1 font-sans text-xs font-black text-[#9B6A00] dark:bg-goose-950 dark:text-goose-200"
              >
                {theme}
              </span>
            ))}
          </div>
        </div>

        <section className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {entries.map((entry) => (
            <RegistryBookCard key={entry.id} entry={entry} />
          ))}
        </section>
      </section>
    </main>
  );
}
