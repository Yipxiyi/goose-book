import Link from "next/link";
import { Flag } from "@phosphor-icons/react/dist/ssr";
import { AuthorCard } from "./AuthorCard";
import { PublicEngagementTracker } from "./PublicEngagementTracker";
import { PublicInteractionPanel } from "./PublicInteractionPanel";
import { PublicReaderActions } from "./PublicReaderActions";
import { LineagePanel } from "@/components/remix/LineagePanel";
import { RemixDialog } from "@/components/remix/RemixDialog";
import { StoryCoverArt } from "@/components/story/StoryCover";
import { APP_SITE_URL } from "@/constants/appRuntime";
import type { PublicShareRecord } from "@/types";

interface PublicReaderShellProps {
  eventToken?: string;
  mode?: "landing" | "read";
  record: PublicShareRecord;
}

function isBodyLikeSummary(value: string): boolean {
  const trimmed = value.trim();

  return (
    trimmed.startsWith("#") ||
    trimmed.includes("---") ||
    trimmed.split("\n").length > 2 ||
    trimmed.length > 260
  );
}

function getPublicSummary(record: PublicShareRecord, lang: "zh" | "en") {
  if (record.summary.trim() && !isBodyLikeSummary(record.summary)) {
    return record.summary.trim();
  }

  if (record.subtitle?.trim()) {
    return record.subtitle.trim();
  }

  if (lang === "zh") {
    return record.sourceTitle
      ? `围绕「${record.sourceTitle}」整理出的公开阅读版本。`
      : "这是一份来自 Goose Book 的公开阅读版本。";
  }

  return record.sourceTitle
    ? `A public reading edition based on ${record.sourceTitle}.`
    : "A public reading edition from Goose Book.";
}

export function PublicReaderShell({
  eventToken,
  mode = "landing",
  record,
}: PublicReaderShellProps) {
  const lang = record.language.startsWith("zh") ? "zh" : "en";
  const labels =
    lang === "zh"
      ? {
          chapters: "章节",
          chapter: "第",
          edition: "公开阅读版本",
          eggSummary: "图书摘要",
          goosehubCopy:
            "标记为可发现的公开版本会作为元数据进入 GooseHub，并保留回到阅读页的入口。",
          goosehubOpen: "打开 GooseHub",
          goosehubTitle: "GooseHub",
          minutes: "分钟",
          report: "报告问题",
          shareSubject: "报告 Goose Book 公开页",
        }
      : {
          chapters: "Chapters",
          chapter: "Chapter",
          edition: "Public Reading Edition",
          eggSummary: "Book Summary",
          goosehubCopy:
            "Public editions marked for discovery are indexed as metadata, with links back to their reading pages.",
          goosehubOpen: "Open GooseHub",
          goosehubTitle: "GooseHub",
          minutes: "min",
          report: "Report",
          shareSubject: "Report Goose Book share",
        };
  const publishDate = new Intl.DateTimeFormat(lang === "zh" ? "zh-CN" : "en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(record.publishedAt));
  const readingMinutes = Math.max(1, Math.round(record.readingTime / 60));
  const shareUrl = `${APP_SITE_URL}/share/${record.id}`;
  const readHref = `/share/${record.id}/read`;
  const chapterHref = (chapterId: string) =>
    mode === "read" ? `#${chapterId}` : `${readHref}#${chapterId}`;
  const summary = getPublicSummary(record, lang);

  return (
    <main className="min-h-screen bg-[#FEFCF9] text-[#2F2B28] dark:bg-gray-950 dark:text-gray-100">
      <PublicEngagementTracker eventToken={eventToken} shareId={record.id} />
      <section className="border-b border-[#E8DED8] bg-[#F6F1EE] dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:px-8 lg:py-16">
          <div className="aspect-[3/4] rounded-[1.75rem] border border-[#E8DED8] bg-white p-5 shadow-[0_24px_60px_rgba(47,43,40,0.12)] dark:border-gray-800 dark:bg-gray-950">
            {record.publicationCover?.coverUrl ? (
              <div
                aria-label={record.title}
                className="h-full w-full rounded-[1.25rem] bg-cover bg-center"
                role="img"
                style={{
                  backgroundImage: `url(${record.publicationCover.coverUrl})`,
                }}
              />
            ) : record.cover ? (
              <StoryCoverArt
                cover={record.cover}
                className="h-full w-full"
              />
            ) : (
              <div className="h-full rounded-[1.25rem] bg-[#F6F1EE] dark:bg-gray-900" />
            )}
          </div>

          <div className="flex min-w-0 flex-col justify-center">
            <div className="font-sans text-xs font-black uppercase tracking-[0.18em] text-[#E89B00]">
              {labels.edition}
            </div>
            <h1 className="mt-3 max-w-3xl font-serif text-5xl font-bold leading-tight sm:text-6xl">
              {record.title}
            </h1>
            {record.subtitle && (
              <p className="mt-5 max-w-2xl font-sans text-lg leading-8 text-[#7D746D] dark:text-gray-300">
                {record.subtitle}
              </p>
            )}
            <div className="mt-7 flex flex-wrap gap-3 font-sans text-sm font-bold text-[#7D746D] dark:text-gray-300">
              <span>{record.author.displayName}</span>
              <span>{readingMinutes} {labels.minutes}</span>
              <span>{record.narrativeStyle}</span>
              <span>{publishDate}</span>
              <span>{record.visibility}</span>
            </div>
            <PublicReaderActions
              eventToken={eventToken}
              readHref={readHref}
              record={record}
              shareUrl={shareUrl}
            />
            <RemixDialog record={record} />
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)_18rem] lg:px-8">
        <aside className="hidden lg:block">
          <div className="sticky top-8 rounded-2xl border border-[#E8DED8] bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              {labels.chapters}
            </div>
            <nav className="mt-3 space-y-2">
              {record.chapters.map((chapter) => (
                <a
                  key={chapter.id}
                  href={chapterHref(chapter.id)}
                  className="block rounded-xl px-3 py-2 font-sans text-sm font-bold text-[#7D746D] hover:bg-[#FFF5D6] hover:text-[#2F2B28] dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gray-100"
                >
                  {chapter.order}. {chapter.title}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        <article className="min-w-0">
          {record.remixAttribution && (
            <div className="mb-8">
              <LineagePanel item={record} lang={lang} />
            </div>
          )}
          <section className="mb-8 rounded-2xl border border-[#E8DED8] bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              {labels.eggSummary}
            </div>
            <p className="mt-3 font-sans text-base leading-8 text-[#5F5751] dark:text-gray-300">
              {summary}
            </p>
          </section>

          {mode === "read" ? (
            <div className="space-y-12">
              {record.chapters.map((chapter) => (
                <section key={chapter.id} id={chapter.id} className="scroll-mt-8">
                  <div className="mb-4 font-sans text-sm font-black uppercase tracking-[0.14em] text-[#E89B00]">
                    {labels.chapter} {chapter.order}
                  </div>
                  <h2 className="mb-5 font-serif text-3xl font-bold leading-tight">
                    {chapter.title}
                  </h2>
                  <div className="whitespace-pre-wrap font-serif text-lg leading-9 text-[#2F2B28] dark:text-gray-100">
                    {chapter.content}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <section className="rounded-2xl border border-[#E8DED8] bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
                {labels.chapters}
              </div>
              <div className="mt-4 grid gap-3">
                {record.chapters.map((chapter) => (
                  <Link
                    key={chapter.id}
                    href={chapterHref(chapter.id)}
                    className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  >
                    {chapter.order}. {chapter.title}
                  </Link>
                ))}
              </div>
            </section>
          )}
          <PublicInteractionPanel
            comments={record.comments}
            lang={lang}
            ratings={record.ratings}
            shareId={record.id}
            title={record.title}
          />
        </article>

        <aside className="space-y-4">
          <AuthorCard author={record.author} lang={lang} />
          <LineagePanel compact item={record} lang={lang} />
          <section className="rounded-2xl border border-[#E8DED8] bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              {labels.goosehubTitle}
            </div>
            <p className="mt-3 font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
              {labels.goosehubCopy}
            </p>
            <Link
              href="/goosehub"
              className="mt-4 inline-flex rounded-full bg-[#FFF5D6] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] dark:bg-goose-900/30 dark:text-goose-200"
            >
              {labels.goosehubOpen}
            </Link>
          </section>
          <a
            href={`mailto:abuse@goose-book.pages.dev?subject=${encodeURIComponent(
              `${labels.shareSubject} ${record.id}`
            )}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E8DED8] bg-white px-4 py-2 font-sans text-sm font-black text-[#7D746D] dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
          >
            <Flag size={17} weight="bold" />
            {labels.report}
          </a>
        </aside>
      </div>
    </main>
  );
}
