"use client";

import Image from "next/image";
import Link from "next/link";
import { RegistryBookCard } from "@/components/goosehub/RegistryBookCard";
import { RegistrySearch } from "@/components/goosehub/RegistrySearch";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import type {
  GooseHubDiscovery,
  GooseHubEntryStats,
  GooseHubRegistryEntry,
} from "@/types";

const LATEST_PAGE_SIZE = 6;
const TRENDING_PREVIEW_LIMIT = 8;

interface GooseHubFilters {
  genre: string;
  language: string;
  tag: string;
}

interface GooseHubDashboardProps {
  discovery: GooseHubDiscovery;
  entries: GooseHubRegistryEntry[];
  filterOptions: GooseHubDiscovery;
  filters: GooseHubFilters;
  languageOptions: string[];
  page: number;
  query: string;
  statsByShareId: Record<string, GooseHubEntryStats>;
}

function getEditorialCopy(
  section: GooseHubDiscovery["editorial"][number],
  lang: "zh" | "en"
) {
  if (lang !== "zh") {
    return {
      description: section.description,
      title: section.title,
    };
  }

  const zhCopies: Record<string, { description: string; title: string }> = {
    "weekly-picks": {
      title: "精选书架预览",
      description: "基于早期阅读信号挑出的草稿书架。",
    },
    "hidden-gems": {
      title: "隐藏好书",
      description: "阅读量不高，但完成信号更好的公开图书。",
    },
    experimental: {
      title: "实验书架",
      description: "结构和形式更特别的公开作品。",
    },
    literary: {
      title: "文学感书架",
      description: "更偏散文与叙事质感的公开作品。",
    },
  };

  return zhCopies[section.id] ?? {
    description: section.description,
    title: section.title,
  };
}

export function GooseHubDashboard({
  discovery,
  entries,
  filterOptions,
  filters,
  languageOptions,
  page,
  query,
  statsByShareId,
}: GooseHubDashboardProps) {
  const isLoaded = usePreferencesStore((state) => state.isLoaded);
  const uiLanguage = usePreferencesStore(
    (state) => state.preferences.uiLanguage
  );
  const lang = isLoaded ? uiLanguage : "zh";
  const totalPages = Math.max(1, Math.ceil(entries.length / LATEST_PAGE_SIZE));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const latestEntries = entries.slice(
    (currentPage - 1) * LATEST_PAGE_SIZE,
    currentPage * LATEST_PAGE_SIZE
  );

  const buildGooseHubHref = (nextPage: number) => {
    const params = new URLSearchParams();

    if (query) {
      params.set("q", query);
    }
    if (filters.genre) {
      params.set("genre", filters.genre);
    }
    if (filters.tag) {
      params.set("tag", filters.tag);
    }
    if (filters.language) {
      params.set("language", filters.language);
    }
    if (nextPage > 1) {
      params.set("page", String(nextPage));
    }

    const search = params.toString();
    return search ? `/goosehub?${search}` : "/goosehub";
  };

  return (
    <main className="min-h-screen bg-[#F6F1EE] text-[#2F2B28] dark:bg-gray-950 dark:text-gray-100">
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-10 grid items-start gap-8 py-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(16rem,0.35fr)]">
          <div>
            <p className="font-sans text-sm font-black uppercase tracking-[0.18em] text-[#E89B00]">
              {lang === "zh" ? "GooseHub 书集" : "GooseHub Registry"}
            </p>
            <h1 className="mt-3 max-w-3xl font-serif text-5xl font-bold leading-tight sm:text-6xl">
              {lang === "zh"
                ? "向世界分享你的创作"
                : "Open shelves for public Goose Book editions."}
            </h1>
            <p className="mt-5 max-w-2xl font-sans text-base leading-7 text-[#7D746D] dark:text-gray-300">
              {lang === "zh"
                ? "在这里发现大家开源、分享和共创的书籍：有 AI 生成的知识故事，也有在 Goose Book 里打磨出来的公开作品。"
                : "Metadata-first discovery for public books. GooseHub indexes title, author, tags, language, version, and links to the author-owned reading bundle."}
            </p>
            <div className="mt-6 w-full max-w-xl">
              <Image
                src="/brand/illustrations/goosehub-hero.png"
                alt={
                  lang === "zh"
                    ? "GooseHub 公开书架插图"
                    : "GooseHub public bookshelf illustration"
                }
                width={1536}
                height={1024}
                priority
                className="h-auto w-full select-none object-contain drop-shadow-[0_24px_34px_rgba(47,43,40,0.14)]"
              />
              <p className="mt-4 max-w-lg font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-400">
                {lang === "zh"
                  ? "目前收录的图书均来源于 Goose Book 社区分享；每本公开图书都会保留作者署名与阅读入口。"
                  : "Every book collected here comes from Goose Book community sharing, with author credit and a public reading entry preserved."}
              </p>
            </div>
          </div>
          <div className="rounded-[1.75rem] border border-[#E8DED8] bg-white p-5 shadow-[0_14px_34px_rgba(47,43,40,0.06)] dark:border-gray-800 dark:bg-gray-900 lg:mt-10">
            <div>
              <p className="font-sans text-5xl font-black leading-none text-[#FBB929]">
                {entries.length}
              </p>
              <p className="mt-2 font-sans text-sm font-black text-[#7D746D] dark:text-gray-300">
                {lang === "zh" ? "本公开图书" : "public editions"}
              </p>
            </div>
            <div className="mt-5">
              <RegistrySearch
                genres={filterOptions.genres}
                lang={lang}
                languageOptions={languageOptions}
                query={query}
                selectedGenre={filters.genre}
                selectedLanguage={filters.language}
                selectedTag={filters.tag}
                tags={filterOptions.themes}
              />
            </div>
          </div>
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
            <div className="relative -mx-4 sm:-mx-6 lg:-mx-8">
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#FEFCF9] to-transparent dark:from-gray-950" />
              <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#FEFCF9] to-transparent dark:from-gray-950" />
              <div className="overflow-x-auto px-4 pb-3 sm:px-6 lg:px-8">
              <div className="flex w-max gap-5">
                {discovery.trending
                  .slice(0, TRENDING_PREVIEW_LIMIT)
                  .map((item) => (
                    <div
                      key={item.entry.id}
                      className="w-[19rem] shrink-0 sm:w-[22rem] xl:w-[24rem]"
                    >
                      <RegistryBookCard
                        entry={item.entry}
                        lang={lang}
                        stats={item.stats}
                      />
                    </div>
                  ))}
              </div>
              </div>
            </div>
          </section>
        )}

        {discovery.editorial.length > 0 && (
          <section className="mt-10">
            <p className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              {lang === "zh" ? "精选书架预览" : "Curated Shelves Preview"}
            </p>
            <div className="mt-3 grid gap-5 lg:grid-cols-2">
              {discovery.editorial.map((section) => {
                const copy = getEditorialCopy(section, lang);

                return (
                  <article
                    key={section.id}
                    className="rounded-[1.75rem] border border-[#E8DED8] bg-white p-5 shadow-[0_14px_34px_rgba(47,43,40,0.06)] dark:border-gray-800 dark:bg-gray-900"
                  >
                    <h2 className="font-serif text-2xl font-bold">
                      {copy.title}
                    </h2>
                    <p className="mt-2 font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
                      {copy.description}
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
                );
              })}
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
            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between gap-3 rounded-[1.25rem] border border-[#E8DED8] bg-white px-4 py-3 font-sans text-sm font-black text-[#2F2B28] dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
                {currentPage > 1 ? (
                  <Link
                    href={buildGooseHubHref(currentPage - 1)}
                    className="rounded-full border border-[#E8DED8] px-4 py-2 transition-colors hover:border-[#FBB929] dark:border-gray-700"
                  >
                    {lang === "zh" ? "上一页" : "Previous"}
                  </Link>
                ) : (
                  <span className="rounded-full border border-[#E8DED8] px-4 py-2 text-[#B6AAA2] dark:border-gray-800 dark:text-gray-600">
                    {lang === "zh" ? "上一页" : "Previous"}
                  </span>
                )}
                <span className="text-[#7D746D] dark:text-gray-400">
                  {currentPage} / {totalPages}
                </span>
                {currentPage < totalPages ? (
                  <Link
                    href={buildGooseHubHref(currentPage + 1)}
                    className="rounded-full border border-[#E8DED8] px-4 py-2 transition-colors hover:border-[#FBB929] dark:border-gray-700"
                  >
                    {lang === "zh" ? "下一页" : "Next"}
                  </Link>
                ) : (
                  <span className="rounded-full border border-[#E8DED8] px-4 py-2 text-[#B6AAA2] dark:border-gray-800 dark:text-gray-600">
                    {lang === "zh" ? "下一页" : "Next"}
                  </span>
                )}
              </div>
            )}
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
