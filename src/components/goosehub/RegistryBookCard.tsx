import Link from "next/link";
import {
  BookOpen,
  Clock,
  GlobeHemisphereEast,
  Star,
} from "@phosphor-icons/react/dist/ssr";
import { StoryCoverArt } from "@/components/story/StoryCover";
import type { GooseHubEntryStats, GooseHubRegistryEntry } from "@/types";

interface RegistryBookCardProps {
  entry: GooseHubRegistryEntry;
  lang?: "zh" | "en";
  stats?: GooseHubEntryStats;
}

export function RegistryBookCard({
  entry,
  lang = "en",
  stats,
}: RegistryBookCardProps) {
  const readingMinutes = Math.max(1, Math.round(entry.readingTime / 60));
  const completionRate =
    stats && stats.reads > 0
      ? Math.min(100, Math.round((stats.completions / stats.reads) * 100))
      : 0;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-[#E8DED8] bg-white shadow-[0_18px_44px_rgba(47,43,40,0.08)] transition-transform hover:-translate-y-1 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex aspect-[5/3] items-center justify-center bg-[#F6F1EE] p-5 dark:bg-gray-800">
        {entry.publicationCover?.coverUrl ? (
          <div
            aria-label={entry.title}
            className="h-full w-auto aspect-[2/3] max-w-[48%] rounded-[1rem] bg-cover bg-center shadow-[0_18px_30px_rgba(47,43,40,0.2)]"
            role="img"
            style={{ backgroundImage: `url(${entry.publicationCover.coverUrl})` }}
          />
        ) : entry.cover ? (
          <StoryCoverArt
            cover={entry.cover}
            compact
            className="h-full w-auto max-w-[48%] shadow-[0_18px_30px_rgba(47,43,40,0.2)]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-[1.25rem] border border-[#E8DED8] bg-white text-[#E89B00] dark:border-gray-700 dark:bg-gray-900">
            <GlobeHemisphereEast size={36} weight="duotone" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap gap-2">
          {entry.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[#FFF5D6] px-3 py-1 font-sans text-xs font-black text-[#9B6A00] dark:bg-goose-950 dark:text-goose-200"
            >
              {tag}
            </span>
          ))}
        </div>

        <h3 className="mt-4 line-clamp-2 font-sans text-lg font-black leading-snug text-[#2F2B28] dark:text-gray-100">
          {entry.title}
        </h3>

        <p className="mt-4 line-clamp-3 font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
          {entry.description}
        </p>

        <div className="mt-5 flex flex-wrap gap-3 font-sans text-xs font-bold text-[#7D746D] dark:text-gray-400">
          <span className="inline-flex items-center gap-1">
            <Clock size={15} weight="bold" />
            {readingMinutes} {lang === "zh" ? "分钟" : "min"}
          </span>
          <span>{entry.language}</span>
          <span>{entry.version}</span>
          {stats && stats.reads > 0 && (
            <span>
              {completionRate}% {lang === "zh" ? "读完" : "complete"}
            </span>
          )}
          {entry.ratingSummary && entry.ratingSummary.count > 0 && (
            <span className="inline-flex items-center gap-1">
              <Star size={14} weight="fill" />
              {entry.ratingSummary.average.toFixed(1)} ({entry.ratingSummary.count})
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-6">
          <Link
            href={`/author/${encodeURIComponent(entry.author.id)}`}
            className="min-w-0 font-sans text-sm font-black text-[#E89B00] hover:text-[#2F2B28] dark:text-goose-300 dark:hover:text-gray-100"
          >
            <span className="line-clamp-1">{entry.author.displayName}</span>
          </Link>
          <Link
            href={entry.shareUrl}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00] hover:text-white"
          >
            <BookOpen size={17} weight="bold" />
            {lang === "zh" ? "阅读" : "Read"}
          </Link>
        </div>
      </div>
    </article>
  );
}
