"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { StoryGraph } from "@/components/graph/StoryGraph";
import { GooseMessage } from "@/components/goose/GooseMessage";
import { buildStoryGraph } from "@/lib/services";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";

export default function GraphPage() {
  const searchParams = useSearchParams();
  const storyId = searchParams.get("id") ?? undefined;
  const { preferences } = usePreferencesStore();
  const { loadStories, stories } = useStoryStore();
  const lang = preferences.uiLanguage;

  useEffect(() => {
    void loadStories();
  }, [loadStories]);

  const rootStory = storyId
    ? stories.find((story) => story.id === storyId)
    : undefined;
  const graph = useMemo(() => buildStoryGraph(stories, storyId), [stories, storyId]);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 rounded-[2rem] border border-[#E8DED8] bg-white p-6 shadow-[0_18px_48px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900">
        <div>
          <p className="font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
            Story Universe Graph
          </p>
          <h1 className="mt-2 font-sans text-4xl font-black text-[#2F2B28] dark:text-gray-100">
            {rootStory?.title ?? (lang === "zh" ? "故事宇宙地图" : "Story universe map")}
          </h1>
          <p className="mt-3 max-w-2xl font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
            {lang === "zh"
              ? "故事、主题和好奇链接会在这里长成一张可继续探索的地图。"
              : "Stories, topics, and curiosity links grow into a map you can keep exploring."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/library"
            className="rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          >
            {lang === "zh" ? "回到书架" : "Back to shelves"}
          </Link>
          {rootStory && (
            <Link
              href={`/reader?id=${rootStory.id}`}
              className="rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] hover:bg-[#E89B00]"
            >
              {lang === "zh" ? "继续阅读" : "Continue reading"}
            </Link>
          )}
        </div>
      </div>

      {graph.nodes.length > 0 ? (
        <StoryGraph graph={graph} lang={lang} />
      ) : (
        <GooseMessage>
          {lang === "zh"
            ? "还没有足够的好奇链接。读完故事后，地图会慢慢亮起来。"
            : "There are not enough curiosity links yet. Finish a story and the map will begin to glow."}
        </GooseMessage>
      )}
    </main>
  );
}
