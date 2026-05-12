"use client";

import { useState } from "react";
import { CaretDown, SlidersHorizontal } from "@phosphor-icons/react";

interface RegistrySearchProps {
  genres: Array<{ label: string; count: number }>;
  lang?: "zh" | "en";
  languageOptions: string[];
  query: string;
  selectedGenre: string;
  selectedLanguage: string;
  selectedTag: string;
  tags: Array<{ label: string; count: number }>;
}

export function RegistrySearch({
  genres,
  lang = "en",
  languageOptions,
  query,
  selectedGenre,
  selectedLanguage,
  selectedTag,
  tags,
}: RegistrySearchProps) {
  const hasActiveFilters = Boolean(
    selectedGenre || selectedLanguage || selectedTag
  );
  const [isExpanded, setIsExpanded] = useState(hasActiveFilters);

  return (
    <form
      action="/goosehub"
      className="rounded-[1.5rem] border border-[#E8DED8] bg-white p-3 shadow-[0_12px_30px_rgba(47,43,40,0.07)] dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="goosehub-search" className="sr-only">
          {lang === "zh" ? "搜索 GooseHub" : "Search GooseHub"}
        </label>
        <input
          id="goosehub-search"
          name="q"
          defaultValue={query}
          placeholder={
            lang === "zh"
              ? "搜索标题、作者、标签或文体..."
              : "Search title, author, tag, genre..."
          }
          className="min-h-12 flex-1 rounded-2xl border border-transparent bg-[#F6F1EE] px-4 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:bg-gray-800 dark:text-gray-100"
        />
        <button
          type="button"
          onClick={() => setIsExpanded((value) => !value)}
          className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full border px-4 font-sans text-sm font-black transition-colors ${
            hasActiveFilters
              ? "border-[#FBB929] bg-[#FFF5D6] text-[#9B6A00] dark:border-goose-800 dark:bg-goose-950 dark:text-goose-200"
              : "border-[#E8DED8] bg-white text-[#2F2B28] hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          }`}
          aria-expanded={isExpanded}
          aria-controls="goosehub-custom-filters"
        >
          <SlidersHorizontal size={17} weight="bold" />
          {lang === "zh" ? "筛选" : "Filters"}
          <CaretDown
            size={15}
            weight="bold"
            className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
          />
        </button>
        <button
          type="submit"
          className="min-h-12 rounded-full bg-[#FBB929] px-5 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00] hover:text-white"
        >
          {lang === "zh" ? "搜索" : "Search"}
        </button>
      </div>

      {isExpanded && (
        <div
          id="goosehub-custom-filters"
          className="mt-3 grid gap-3 border-t border-[#E8DED8] pt-3 dark:border-gray-800 sm:grid-cols-3"
        >
          <label className="font-sans text-xs font-black uppercase tracking-[0.12em] text-[#7D746D] dark:text-gray-400">
            {lang === "zh" ? "文体" : "Genre"}
            <select
              name="genre"
              defaultValue={selectedGenre}
              className="mt-2 min-h-11 w-full rounded-2xl border border-transparent bg-[#F6F1EE] px-3 font-sans text-sm font-bold normal-case tracking-normal text-[#2F2B28] outline-none focus:border-[#FBB929] dark:bg-gray-800 dark:text-gray-100"
            >
              <option value="">{lang === "zh" ? "全部文体" : "All genres"}</option>
              {genres.slice(0, 10).map((genre) => (
                <option key={genre.label} value={genre.label}>
                  {genre.label} ({genre.count})
                </option>
              ))}
            </select>
          </label>
          <label className="font-sans text-xs font-black uppercase tracking-[0.12em] text-[#7D746D] dark:text-gray-400">
            {lang === "zh" ? "标签" : "Tag"}
            <select
              name="tag"
              defaultValue={selectedTag}
              className="mt-2 min-h-11 w-full rounded-2xl border border-transparent bg-[#F6F1EE] px-3 font-sans text-sm font-bold normal-case tracking-normal text-[#2F2B28] outline-none focus:border-[#FBB929] dark:bg-gray-800 dark:text-gray-100"
            >
              <option value="">{lang === "zh" ? "全部标签" : "All tags"}</option>
              {tags.slice(0, 10).map((tag) => (
                <option key={tag.label} value={tag.label}>
                  {tag.label} ({tag.count})
                </option>
              ))}
            </select>
          </label>
          <label className="font-sans text-xs font-black uppercase tracking-[0.12em] text-[#7D746D] dark:text-gray-400">
            {lang === "zh" ? "语言" : "Language"}
            <select
              name="language"
              defaultValue={selectedLanguage}
              className="mt-2 min-h-11 w-full rounded-2xl border border-transparent bg-[#F6F1EE] px-3 font-sans text-sm font-bold normal-case tracking-normal text-[#2F2B28] outline-none focus:border-[#FBB929] dark:bg-gray-800 dark:text-gray-100"
            >
              <option value="">{lang === "zh" ? "全部语言" : "All languages"}</option>
              {languageOptions.map((language) => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
    </form>
  );
}
