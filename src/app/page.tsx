"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import { getLayerByLevel, getNarrativeStyleName } from "@/constants";
import type { NarrativeStyle } from "@/types";

const DAILY_CURIOSITIES_ZH = [
  "为什么企鹅不会飞？",
  "玻璃是怎么做出来的？",
  "WiFi 信号怎么穿墙？",
  "为什么我们会打哈欠？",
  "冰淇淋为什么会冒烟？",
  "为什么有些人方向感特别好？",
  "咖啡因到底是怎么让人清醒的？",
];

const DAILY_CURIOSITIES_EN = [
  "Why can't penguins fly?",
  "How is glass made?",
  "How does WiFi pass through walls?",
  "Why do we yawn?",
  "Why does ice cream smoke?",
  "Why are some people so good with directions?",
  "How does caffeine keep you awake?",
];

export default function HomePage() {
  const router = useRouter();
  const { narrativeStylePresets, preferences, t } = usePreferencesStore();
  const { stories, history, loadStories, loadHistory } = useStoryStore();

  useEffect(() => {
    loadStories();
    loadHistory();
  }, [loadStories, loadHistory]);

  const recentStories = stories.slice(0, 5);
  const recentHistory = history.slice(0, 5);

  // Pick a "daily curiosity" based on the day
  const dayIndex = new Date().getDate() % DAILY_CURIOSITIES_ZH.length;
  const dailyTopic =
    preferences.uiLanguage === "zh"
      ? DAILY_CURIOSITIES_ZH[dayIndex]
      : DAILY_CURIOSITIES_EN[dayIndex];

  const handleDailyCuriosity = () => {
    router.push(`/explore?topic=${encodeURIComponent(dailyTopic)}`);
  };

  return (
    <div className="max-w-2xl lg:max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-3 text-gray-800 dark:text-gray-100">
          {t("home.title")}
        </h1>
        <p className="text-lg text-gray-500 dark:text-gray-400 mb-8">{t("home.subtitle")}</p>

        {/* Daily curiosity card */}
        <button
          onClick={handleDailyCuriosity}
          className="w-full max-w-md mx-auto block p-6 bg-gradient-to-br from-goose-50 to-warm-100 dark:from-goose-900/20 dark:to-gray-800 rounded-2xl border border-goose-200 dark:border-goose-800/30 hover:shadow-lg transition-all duration-200 cursor-pointer text-left"
        >
          <div className="text-xs font-sans text-goose-600 dark:text-goose-400 mb-2 uppercase tracking-wider">
            {t("home.dailyCuriosity")}
          </div>
          <div className="text-xl font-bold text-gray-800 dark:text-gray-100">{dailyTopic}</div>
          <div className="text-sm text-gray-500 dark:text-gray-400 mt-2 font-sans">
            {preferences.uiLanguage === "zh"
              ? "点击开始探索 →"
              : "Click to explore →"}
          </div>
        </button>
      </div>

      {/* Quick action */}
      <div className="mb-8">
        <Link
          href="/explore"
          className="block w-full py-3 px-6 bg-goose-500 text-white text-center rounded-xl font-sans font-medium hover:bg-goose-600 transition-colors"
        >
          {t("home.startExploring")}
        </Link>
      </div>

      {/* Recent reading */}
      {recentHistory.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-bold mb-4 text-gray-700 dark:text-gray-200 font-sans">
            {t("home.recentReading")}
          </h2>
          <div className="space-y-3">
            {recentHistory.map((entry) => {
              const layer = getLayerByLevel(entry.currentLayer);
              return (
                <Link
                  key={entry.storyId}
                  href={`/reader?id=${entry.storyId}`}
                  className="block p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-goose-200 dark:hover:border-goose-700 hover:shadow-sm transition-all"
                >
                  <div className="font-bold text-gray-800 dark:text-gray-100 mb-1">
                    {entry.title}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400 font-sans">
                    <span>
                      {layer.code} · {layer.readTimeLabel[preferences.uiLanguage]}
                    </span>
                    <span>·</span>
                    <span>
                      {getNarrativeStyleName(
                        entry.narrativeStyle as NarrativeStyle,
                        preferences.uiLanguage,
                        narrativeStylePresets
                      )}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* All stories */}
      {recentStories.length > 0 && (
        <section>
          <h2 className="text-lg font-bold mb-4 text-gray-700 dark:text-gray-200 font-sans">
            {preferences.uiLanguage === "zh" ? "我的故事" : "My Stories"}
          </h2>
          <div className="space-y-3">
            {recentStories.map((story) => {
              const layer = getLayerByLevel(story.currentLayer);
              return (
                <Link
                  key={story.id}
                  href={`/reader?id=${story.id}`}
                  className="block p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-goose-200 dark:hover:border-goose-700 hover:shadow-sm transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-gray-800 dark:text-gray-100 mb-1">
                        {story.title}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400 font-sans">
                        <span>
                          {layer.code} ·{" "}
                          {layer.readTimeLabel[preferences.uiLanguage]}
                        </span>
                        {story.isFavorited && <span>❤️</span>}
                      </div>
                    </div>
                    <div className="text-xs text-gray-400 dark:text-gray-500 font-sans">
                      {formatRelativeTime(story.createdAt, preferences.uiLanguage)}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Empty state */}
      {recentStories.length === 0 && recentHistory.length === 0 && (
        <div className="text-center py-12 text-gray-400 dark:text-gray-500">
          <div className="text-5xl mb-4">🪿</div>
          <p>{t("home.noStories")}</p>
        </div>
      )}
    </div>
  );
}

function formatRelativeTime(dateStr: string, lang: "zh" | "en"): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (lang === "zh") {
    if (diffMin < 1) return "刚刚";
    if (diffMin < 60) return `${diffMin}分钟前`;
    if (diffHour < 24) return `${diffHour}小时前`;
    if (diffDay < 7) return `${diffDay}天前`;
    return date.toLocaleDateString("zh-CN");
  }

  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-US");
}
