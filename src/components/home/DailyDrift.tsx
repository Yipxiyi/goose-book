"use client";

import type { DailyCuriosity } from "@/types";
import { getDailyDriftCopy } from "@/lib/services";
import { GooseMessage } from "@/components/goose/GooseMessage";

interface DailyDriftProps {
  daily: DailyCuriosity;
  activeTopic: DailyCuriosity["topics"][number];
  alternatives: DailyCuriosity["topics"];
  lang: "zh" | "en";
  onOpen: (topic: DailyCuriosity["topics"][number]) => void;
  onSwap: () => void;
  onSelect: (topicId: string) => void;
}

export function DailyDrift({
  daily,
  activeTopic,
  alternatives,
  lang,
  onOpen,
  onSwap,
  onSelect,
}: DailyDriftProps) {
  const copy = getDailyDriftCopy(daily, lang);

  return (
    <section className="text-left lg:col-span-2">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-xs font-sans uppercase tracking-[0.18em] text-[#E89B00]">
          {copy.eyebrow}
        </div>
        <button
          type="button"
          onClick={onSwap}
          className="rounded-full border border-[#E8DED8] bg-white px-3 py-1.5 text-sm font-sans font-black text-[#7D746D] transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
        >
          {lang === "zh" ? "换一封" : "Another drift"}
        </button>
      </div>

      <button
        type="button"
        onClick={() => onOpen(activeTopic)}
        className="mb-4 block w-full rounded-[2rem] border border-[#E8DED8] bg-gradient-to-br from-white via-[#FFF7DC] to-[#F8D98E] p-6 text-left shadow-[0_18px_38px_rgba(47,43,40,0.08)] transition-all hover:-translate-y-0.5 hover:shadow-[0_24px_46px_rgba(47,43,40,0.12)] dark:border-goose-800/30 dark:from-goose-900/20 dark:to-gray-800"
      >
        <div className="mb-2 text-sm font-sans font-black text-[#E89B00]">
          {copy.title}
        </div>
        <div className="text-2xl font-black text-[#2F2B28] dark:text-gray-100">
          {activeTopic.topic}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {activeTopic.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-white/80 px-3 py-1 text-xs font-sans text-[#7D746D] dark:bg-gray-900/40 dark:text-gray-300"
            >
              {tag}
            </span>
          ))}
        </div>
      </button>

      <div className="mb-6">
        <GooseMessage>{copy.note}</GooseMessage>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {alternatives.map((topic) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => onSelect(topic.id)}
              className="rounded-xl border border-[#E8DED8] bg-white p-4 text-left transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="font-sans font-black text-[#2F2B28] dark:text-gray-100">
                {topic.topic}
              </div>
              <div className="mt-2 text-xs font-sans text-[#7D746D] dark:text-gray-400">
                {topic.tags.join(" · ")}
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
