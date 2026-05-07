"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";

export default function JourneyPage() {
  const { preferences, t } = usePreferencesStore();
  const { journal, loadJournal } = useStoryStore();
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState("");

  useEffect(() => {
    void loadJournal();
  }, [loadJournal]);

  const tags = useMemo(
    () =>
      Array.from(new Set(journal.flatMap((entry) => entry.tags))).sort((left, right) =>
        left.localeCompare(right)
      ),
    [journal]
  );

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return journal.filter((entry) => {
      const matchesQuery =
        !query ||
        entry.topic.toLowerCase().includes(query) ||
        entry.title.toLowerCase().includes(query);
      const matchesTag = !activeTag || entry.tags.includes(activeTag);
      return matchesQuery && matchesTag;
    });
  }, [activeTag, journal, search]);

  const topFields = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of journal) {
      for (const tag of entry.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }

    return Array.from(counts.entries())
      .sort((left, right) => right[1] - left[1])
      .slice(0, 5);
  }, [journal]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="mb-3 text-3xl font-bold text-gray-800 dark:text-gray-100">
          {t("journey.title")}
        </h1>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("journey.searchPlaceholder")}
          className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-sans text-gray-800 focus:border-goose-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        />
      </div>

      {topFields.length > 0 && (
        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <div className="mb-3 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
            {t("journey.recentFields")}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTag("")}
              className={`rounded-full px-3 py-1 text-sm font-sans ${
                !activeTag
                  ? "bg-goose-500 text-white"
                  : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-200"
              }`}
            >
              {t("journey.all")}
            </button>
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                className={`rounded-full px-3 py-1 text-sm font-sans ${
                  activeTag === tag
                    ? "bg-goose-500 text-white"
                    : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-200"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </section>
      )}

      {filteredEntries.length > 0 ? (
        <div className="space-y-4">
          {filteredEntries.map((entry) => (
            <Link
              key={entry.storyId}
              href={`/reader?id=${entry.storyId}`}
              className="block rounded-2xl border border-gray-200 bg-white p-5 transition-colors hover:border-goose-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-goose-700"
            >
              <div className="mb-2 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-gray-800 dark:text-gray-100">
                    {entry.title}
                  </div>
                  <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {entry.topic}
                  </div>
                </div>
                <div className="text-xs font-sans text-gray-400 dark:text-gray-500">
                  {new Date(entry.lastReadAt).toLocaleDateString(
                    preferences.uiLanguage === "zh" ? "zh-CN" : "en-US"
                  )}
                </div>
              </div>
              <div className="mb-3 text-sm text-gray-600 dark:text-gray-300">
                {entry.summary}
              </div>
              <div className="flex flex-wrap gap-2">
                {entry.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-goose-50 px-3 py-1 text-xs font-sans text-goose-700 dark:bg-goose-900/20 dark:text-goose-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-gray-500 dark:border-gray-700 dark:text-gray-400">
          {t("journey.empty")}
        </div>
      )}
    </div>
  );
}
