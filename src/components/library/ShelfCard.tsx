"use client";

import Link from "next/link";
import type { Story, StoryShelf } from "@/types";
import { StoryCover } from "@/components/story/StoryCover";

interface ShelfCardProps {
  shelf: StoryShelf;
  allShelves?: StoryShelf[];
  stories: Story[];
  lang: "zh" | "en";
  onPinStoryToShelf?: (storyId: string, shelfId: string) => void;
}

export function ShelfCard({
  shelf,
  allShelves = [],
  stories,
  lang,
  onPinStoryToShelf,
}: ShelfCardProps) {
  const shelfStories = shelf.storyIds
    .map((storyId) => stories.find((story) => story.id === storyId))
    .filter(Boolean) as Story[];
  const [featured, ...rest] = shelfStories;

  return (
    <article className="rounded-[2rem] border border-[#E8DED8] bg-white p-4 shadow-[0_18px_38px_rgba(47,43,40,0.08)] dark:border-gray-700 dark:bg-gray-900">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
            {shelf.visualTheme ?? "shelf"}
          </div>
          <h2 className="mt-1 font-sans text-xl font-black text-[#2F2B28] dark:text-gray-100">
            {shelf.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#7D746D] dark:text-gray-400">
            {shelf.description}
          </p>
        </div>
        <span className="rounded-full bg-[#F6F1EE] px-3 py-1 text-xs font-sans font-black text-[#7D746D] dark:bg-gray-800 dark:text-gray-300">
          {shelfStories.length} {lang === "zh" ? "本" : "books"}
        </span>
      </div>

      {featured ? (
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4">
          <Link href={`/reader?id=${featured.id}`} className="block">
            <StoryCover story={featured} compact />
          </Link>
          <div className="min-w-0">
            <Link
              href={`/reader?id=${featured.id}`}
              className="block truncate font-sans font-black text-[#2F2B28] hover:text-[#E89B00] dark:text-gray-100"
            >
              {featured.title}
            </Link>
            {onPinStoryToShelf && allShelves.length > 1 && (
              <ShelfPicker
                storyId={featured.id}
                currentShelfId={shelf.id}
                shelves={allShelves}
                lang={lang}
                onPinStoryToShelf={onPinStoryToShelf}
              />
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              {featured.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[#F6F1EE] px-2 py-1 text-xs font-sans text-[#7D746D] dark:bg-gray-800 dark:text-gray-300"
                >
                  {tag}
                </span>
              ))}
            </div>
            {rest.length > 0 && (
              <div className="mt-4 space-y-2">
                {rest.slice(0, 3).map((story) => (
                  <div
                    key={story.id}
                    className="rounded-xl border border-[#E8DED8] px-3 py-2 text-sm font-sans font-bold text-[#7D746D] dark:border-gray-700 dark:text-gray-300"
                  >
                    <Link
                      href={`/reader?id=${story.id}`}
                      className="block truncate hover:text-[#2F2B28] dark:hover:text-gray-100"
                    >
                      {story.title}
                    </Link>
                    {onPinStoryToShelf && allShelves.length > 1 && (
                      <ShelfPicker
                        storyId={story.id}
                        currentShelfId={shelf.id}
                        shelves={allShelves}
                        lang={lang}
                        onPinStoryToShelf={onPinStoryToShelf}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#E8DED8] p-6 text-center text-sm font-sans text-[#7D746D] dark:border-gray-700 dark:text-gray-400">
          {lang === "zh" ? "等待更多故事漂入这里。" : "Waiting for more stories to drift in."}
        </div>
      )}
    </article>
  );
}

function ShelfPicker({
  storyId,
  currentShelfId,
  shelves,
  lang,
  onPinStoryToShelf,
}: {
  storyId: string;
  currentShelfId: string;
  shelves: StoryShelf[];
  lang: "zh" | "en";
  onPinStoryToShelf: (storyId: string, shelfId: string) => void;
}) {
  return (
    <select
      value=""
      onChange={(event) => {
        if (event.target.value) {
          onPinStoryToShelf(storyId, event.target.value);
          event.target.value = "";
        }
      }}
      className="mt-2 w-full rounded-xl border border-[#E8DED8] bg-white px-2 py-1 text-xs font-sans font-bold text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
    >
      <option value="">
        {lang === "zh" ? "加入其他书架" : "Pin to shelf"}
      </option>
      {shelves
        .filter((item) => item.id !== currentShelfId)
        .map((item) => (
          <option key={item.id} value={item.id}>
            {item.title}
          </option>
        ))}
    </select>
  );
}
