import Link from "next/link";
import { BookmarkSimple, Flag, ShareNetwork } from "@phosphor-icons/react/dist/ssr";
import { AuthorCard } from "./AuthorCard";
import { APP_SITE_URL } from "@/constants/appRuntime";
import type { PublicShareRecord } from "@/types";

interface PublicReaderShellProps {
  record: PublicShareRecord;
}

export function PublicReaderShell({ record }: PublicReaderShellProps) {
  const publishDate = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(record.publishedAt));
  const readingMinutes = Math.max(1, Math.round(record.readingTime / 60));
  const shareUrl = `${APP_SITE_URL}/share/${record.id}`;

  return (
    <main className="min-h-screen bg-[#FEFCF9] text-[#2F2B28]">
      <section className="border-b border-[#E8DED8] bg-[#F6F1EE]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:px-8 lg:py-16">
          <div className="aspect-[3/4] rounded-[1.75rem] border border-[#E8DED8] bg-white p-5 shadow-[0_24px_60px_rgba(47,43,40,0.12)]">
            <div className="flex h-full flex-col justify-between rounded-[1.25rem] bg-[#2F2B28] p-5 text-white">
              <div className="font-sans text-xs font-black uppercase tracking-[0.18em] text-[#FBB929]">
                Goose Book
              </div>
              <div>
                <div className="font-serif text-3xl font-bold leading-tight">
                  {record.title}
                </div>
                {record.subtitle && (
                  <p className="mt-3 font-sans text-sm leading-6 text-white/75">
                    {record.subtitle}
                  </p>
                )}
              </div>
              <div className="font-sans text-xs text-white/70">
                {record.author.displayName}
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-col justify-center">
            <div className="font-sans text-xs font-black uppercase tracking-[0.18em] text-[#E89B00]">
              Public Reading Edition
            </div>
            <h1 className="mt-3 max-w-3xl font-serif text-5xl font-bold leading-tight sm:text-6xl">
              {record.title}
            </h1>
            {record.subtitle && (
              <p className="mt-5 max-w-2xl font-sans text-lg leading-8 text-[#7D746D]">
                {record.subtitle}
              </p>
            )}
            <div className="mt-7 flex flex-wrap gap-3 font-sans text-sm font-bold text-[#7D746D]">
              <span>{record.author.displayName}</span>
              <span>{readingMinutes} min</span>
              <span>{record.narrativeStyle}</span>
              <span>{publishDate}</span>
              <span>{record.visibility}</span>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(
                  shareUrl
                )}&text=${encodeURIComponent(record.title)}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28]"
              >
                <ShareNetwork size={17} weight="bold" />
                Share
              </a>
              <a
                href={`mailto:?subject=${encodeURIComponent(
                  record.title
                )}&body=${encodeURIComponent(shareUrl)}`}
                className="inline-flex items-center gap-2 rounded-full border border-[#E8DED8] bg-white px-4 py-2 font-sans text-sm font-black text-[#2F2B28]"
              >
                <BookmarkSimple size={17} weight="bold" />
                Save Link
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)_18rem] lg:px-8">
        <aside className="hidden lg:block">
          <div className="sticky top-8 rounded-2xl border border-[#E8DED8] bg-white p-4">
            <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              Chapters
            </div>
            <nav className="mt-3 space-y-2">
              {record.chapters.map((chapter) => (
                <a
                  key={chapter.id}
                  href={`#${chapter.id}`}
                  className="block rounded-xl px-3 py-2 font-sans text-sm font-bold text-[#7D746D] hover:bg-[#FFF5D6] hover:text-[#2F2B28]"
                >
                  {chapter.order}. {chapter.title}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        <article className="min-w-0">
          <section className="mb-8 rounded-2xl border border-[#E8DED8] bg-white p-5">
            <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              Egg Summary
            </div>
            <p className="mt-3 font-sans text-base leading-8 text-[#5F5751]">
              {record.summary}
            </p>
          </section>

          <div className="space-y-12">
            {record.chapters.map((chapter) => (
              <section key={chapter.id} id={chapter.id} className="scroll-mt-8">
                <div className="mb-4 font-sans text-sm font-black uppercase tracking-[0.14em] text-[#E89B00]">
                  Chapter {chapter.order}
                </div>
                <h2 className="mb-5 font-serif text-3xl font-bold leading-tight">
                  {chapter.title}
                </h2>
                <div className="whitespace-pre-wrap font-serif text-lg leading-9 text-[#2F2B28]">
                  {chapter.content}
                </div>
              </section>
            ))}
          </div>
        </article>

        <aside className="space-y-4">
          <AuthorCard author={record.author} />
          <section className="rounded-2xl border border-[#E8DED8] bg-white p-5">
            <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              GooseHub
            </div>
            <p className="mt-3 font-sans text-sm leading-6 text-[#7D746D]">
              Public editions marked for discovery are indexed as metadata,
              with links back to their reading pages.
            </p>
            <Link
              href="/goosehub"
              className="mt-4 inline-flex rounded-full bg-[#FFF5D6] px-4 py-2 font-sans text-sm font-black text-[#2F2B28]"
            >
              Open GooseHub
            </Link>
          </section>
          <a
            href={`mailto:abuse@goose-book.pages.dev?subject=${encodeURIComponent(
              `Report Goose Book share ${record.id}`
            )}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E8DED8] bg-white px-4 py-2 font-sans text-sm font-black text-[#7D746D]"
          >
            <Flag size={17} weight="bold" />
            Report
          </a>
        </aside>
      </div>
    </main>
  );
}
