"use client";

import Link from "next/link";
import { RegistryBookCard } from "@/components/goosehub/RegistryBookCard";
import { RegistrySearch } from "@/components/goosehub/RegistrySearch";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import type {
  GooseHubDiscovery,
  GooseHubEntryStats,
  GooseHubRegistryEntry,
} from "@/types";

interface GooseHubDashboardProps {
  discovery: GooseHubDiscovery;
  entries: GooseHubRegistryEntry[];
  query: string;
  statsByShareId: Record<string, GooseHubEntryStats>;
}

export function GooseHubDashboard({
  discovery,
  entries,
  query,
  statsByShareId,
}: GooseHubDashboardProps) {
  const isLoaded = usePreferencesStore((state) => state.isLoaded);
  const uiLanguage = usePreferencesStore(
    (state) => state.preferences.uiLanguage
  );
  const lang = isLoaded ? uiLanguage : "zh";
  const latestEntries = entries.slice(0, 18);

  return (
    <main className="min-h-screen bg-[#F6F1EE] text-[#2F2B28] dark:bg-gray-950 dark:text-gray-100">
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 rounded-[2rem] border border-[#E8DED8] bg-[#FEFCF9] p-6 shadow-[0_22px_60px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-8">
          <div>
            <p className="font-sans text-sm font-black uppercase tracking-[0.18em] text-[#E89B00]">
              {lang === "zh" ? "GooseHub 书集" : "GooseHub Registry"}
            </p>
            <h1 className="mt-3 max-w-3xl font-serif text-5xl font-bold leading-tight sm:text-6xl">
              {lang === "zh"
                ? "公开版本的温暖书架。"
                : "Open shelves for public Goose Book editions."}
            </h1>
            <p className="mt-5 max-w-2xl font-sans text-base leading-7 text-[#7D746D] dark:text-gray-300">
              {lang === "zh"
                ? "书集只索引公开图书的标题、作者、标签、语言、版本和阅读链接，不收录私密草稿。"
                : "Metadata-first discovery for public books. GooseHub indexes title, author, tags, language, version, and links to the author-owned reading bundle."}
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-[#E8DED8] bg-white p-5 dark:border-gray-800 dark:bg-gray-950">
            <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              {lang === "zh" ? "书集规则" : "Registry Rules"}
            </div>
            <ul className="mt-4 space-y-3 font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
              <li>
                {lang === "zh"
                  ? "只保存公开元数据，不保存私密草稿。"
                  : "Stores public metadata, not private drafts."}
              </li>
              <li>
                {lang === "zh"
                  ? "只上架公开图书；仅链接可见的分享不会进入书集。"
                  : "Indexes public books only; unlisted links stay off GooseHub."}
              </li>
              <li>
                {lang === "zh"
                  ? "不会包含 API Key、原始 Writer Memory 或 Workspace 笔记。"
                  : "Never includes API keys, raw Writer Memory, or workspace notes."}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6">
          <RegistrySearch lang={lang} query={query} />
        </div>

        <div className="mt-8 flex items-center justify-between gap-4">
          <div>
            <p className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
              {entries.length}{" "}
              {lang === "zh" ? "本公开图书" : "public editions"}
            </p>
            <p className="mt-1 font-sans text-sm text-[#7D746D] dark:text-gray-400">
              {query
                ? lang === "zh"
                  ? `筛选：“${query}”`
                  : `Filtered by "${query}"`
                : lang === "zh"
                ? "最新公开书集条目"
                : "Newest public registry entries"}
            </p>
          </div>
          <Link
            href="/explore"
            className="rounded-full border border-[#E8DED8] bg-white px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
          >
            {lang === "zh" ? "创建图书" : "Create a book"}
          </Link>
        </div>

        {discovery.trending.length > 0 && (
          <section className="mt-6">
            <div className="mb-3 flex items-end justify-between gap-4">
              <div>
                <p className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
                  {lang === "zh" ? "趋势预览" : "Trending Preview"}
                </p>
                <h2 className="font-serif text-3xl font-bold">
                  {lang === "zh"
                    ? "看质量信号，不看噱头。"
                    : "Quality signals, not clickbait."}
                </h2>
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {discovery.trending.slice(0, 6).map((item) => (
                <RegistryBookCard
                  key={item.entry.id}
                  entry={item.entry}
                  lang={lang}
                  stats={item.stats}
                />
              ))}
            </div>
          </section>
        )}

        {discovery.editorial.length > 0 && (
          <section className="mt-10">
            <p className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              {lang === "zh" ? "精选书架预览" : "Curated Shelves Preview"}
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
                  {lang === "zh" ? "新书" : "New"}
                </p>
                <h2 className="font-serif text-3xl font-bold">
                  {lang === "zh"
                    ? "刚刚漂进公开书架。"
                    : "Fresh from the public shelf."}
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
                  lang={lang}
                  stats={statsByShareId[entry.shareId]}
                />
              ))}
            </div>
          </section>
        ) : (
          <section className="mt-5 rounded-[1.75rem] border border-dashed border-[#D8CBC2] bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
            <h2 className="font-serif text-3xl font-bold">
              {lang === "zh" ? "还没有公开图书" : "No public editions yet"}
            </h2>
            <p className="mx-auto mt-3 max-w-xl font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
              {lang === "zh"
                ? "把故事以公开可见性发布后，它会以元数据形式进入 GooseHub。仅链接可见的阅读页仍保持私密链接访问。"
                : "Publish a story with Public visibility to add metadata to GooseHub. Unlisted reading links remain private-by-link."}
            </p>
          </section>
        )}
      </section>
    </main>
  );
}
