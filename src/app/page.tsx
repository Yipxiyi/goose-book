"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Sparkle } from "@phosphor-icons/react";
import {
  buildDailyCuriosity,
  summarizeInterestProfile,
} from "@/lib/services";
import {
  getLayerByLevel,
  getNarrativeStyleName,
  resolveStoryLanguage,
} from "@/constants";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import type { DailyCuriosity, NarrativeStyle } from "@/types";

export default function HomePage() {
  const router = useRouter();
  const { narrativeStylePresets, preferences, t } = usePreferencesStore();
  const {
    dailyCuriosities,
    history,
    journal,
    loadDailyCuriosities,
    loadHistory,
    loadJournal,
    loadStories,
    loadTopicSubmissions,
    saveDailyCuriosityAction,
    stories,
    submitTopicSuggestion,
    topicSubmissions,
  } = useStoryStore();
  const [activeTopicId, setActiveTopicId] = useState<string>("");
  const [topicSuggestion, setTopicSuggestion] = useState("");
  const [suggestionSaved, setSuggestionSaved] = useState(false);

  useEffect(() => {
    void Promise.all([
      loadStories(),
      loadHistory(),
      loadJournal(),
      loadDailyCuriosities(),
      loadTopicSubmissions(),
    ]);
  }, [
    loadDailyCuriosities,
    loadHistory,
    loadJournal,
    loadStories,
    loadTopicSubmissions,
  ]);

  const storyLanguage = resolveStoryLanguage(
    preferences.storyLanguagePreference,
    preferences.uiLanguage
  );
  const todayKey = new Date().toISOString().slice(0, 10);

  const todaysDaily = useMemo(() => {
    const existing = dailyCuriosities.find(
      (entry) => entry.date === todayKey && entry.language === storyLanguage
    );
    return (
      existing ??
      buildDailyCuriosity({
        journal,
        language: storyLanguage,
        stories,
        submissions: topicSubmissions,
      })
    );
  }, [dailyCuriosities, journal, storyLanguage, stories, todayKey, topicSubmissions]);

  useEffect(() => {
    if (!dailyCuriosities.some((entry) => entry.id === todaysDaily.id)) {
      void saveDailyCuriosityAction(todaysDaily);
    }
    if (!activeTopicId) {
      setActiveTopicId(todaysDaily.primaryTopicId);
    }
  }, [activeTopicId, dailyCuriosities, saveDailyCuriosityAction, todaysDaily]);

  const activeDailyTopic =
    todaysDaily.topics.find((topic) => topic.id === activeTopicId) ??
    todaysDaily.topics[0];
  const alternativeTopics = todaysDaily.topics.filter(
    (topic) => topic.id !== activeDailyTopic?.id
  );
  const recentStories = stories.slice(0, 5);
  const recentHistory = history.slice(0, 5);
  const interestProfile = summarizeInterestProfile(journal, stories);

  const handleDailyCuriosity = (daily: DailyCuriosity["topics"][number]) => {
    router.push(
      `/explore?topic=${encodeURIComponent(daily.topic)}&source=daily&tags=${daily.tags.join(",")}`
    );
  };

  const handleSwapDaily = () => {
    const next = alternativeTopics[0] ?? todaysDaily.topics[0];
    if (next) {
      setActiveTopicId(next.id);
    }
  };

  const handleSubmitSuggestion = async () => {
    await submitTopicSuggestion(topicSuggestion, storyLanguage);
    setTopicSuggestion("");
    setSuggestionSaved(true);
    window.setTimeout(() => setSuggestionSaved(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-12 grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(22rem,0.95fr)]">
        <div>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E8DED8] bg-white px-4 py-2 font-sans text-sm font-bold text-[#7D746D] shadow-[0_12px_28px_rgba(47,43,40,0.06)]">
            <Sparkle size={16} weight="fill" />
            {preferences.uiLanguage === "zh" ? "故思书" : "Goose Book"}
          </div>
          <h1 className="mb-4 max-w-3xl text-5xl font-black leading-[0.95] text-[#2F2B28] dark:text-gray-100 md:text-6xl">
            {t("home.title")}
          </h1>
          <p className="mb-8 max-w-2xl text-lg font-semibold leading-relaxed text-[#7D746D] dark:text-gray-400">
            {t("home.subtitle")}
          </p>
        </div>
        <div className="relative hidden min-h-[24rem] lg:block">
          <div className="absolute inset-6 rounded-[3rem] bg-[#FBB929]/25" />
          <Image
            src="/brand/illustrations/reading-pose.png"
            alt="Goose Book reading illustration"
            fill
            sizes="520px"
            className="object-contain drop-shadow-[0_26px_38px_rgba(47,43,40,0.18)]"
            priority
          />
        </div>

        {activeDailyTopic && (
          <section className="text-left lg:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-xs font-sans uppercase tracking-[0.18em] text-goose-600 dark:text-goose-400">
                {t("home.dailyCuriosity")}
              </div>
              <button
                type="button"
                onClick={handleSwapDaily}
                className="rounded-full border border-goose-200 px-3 py-1.5 text-sm font-sans text-goose-700 transition-colors hover:bg-goose-50 dark:border-goose-700 dark:text-goose-300 dark:hover:bg-goose-900/20"
              >
                {t("home.swapDaily")}
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleDailyCuriosity(activeDailyTopic)}
              className="mb-4 block w-full rounded-[2rem] border border-[#E8DED8] bg-gradient-to-br from-white to-[#FFF1CC] p-6 text-left shadow-[0_18px_38px_rgba(47,43,40,0.08)] transition-all hover:-translate-y-0.5 hover:shadow-[0_24px_46px_rgba(47,43,40,0.12)] dark:border-goose-800/30 dark:from-goose-900/20 dark:to-gray-800"
            >
              <div className="mb-2 text-sm font-sans text-goose-700 dark:text-goose-300">
                {t("home.dailyPrimary")}
              </div>
              <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                {activeDailyTopic.topic}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {activeDailyTopic.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-white/80 px-3 py-1 text-xs font-sans text-gray-600 dark:bg-gray-900/40 dark:text-gray-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </button>

            <div className="mb-6">
              <div className="mb-2 text-sm font-sans text-gray-500 dark:text-gray-400">
                {t("home.dailyAlternatives")}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {alternativeTopics.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setActiveTopicId(topic.id)}
                    className="rounded-xl border border-gray-200 bg-white p-4 text-left transition-colors hover:border-goose-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-goose-700"
                  >
                    <div className="font-semibold text-gray-800 dark:text-gray-100">
                      {topic.topic}
                    </div>
                    <div className="mt-2 text-xs font-sans text-gray-500 dark:text-gray-400">
                      {topic.tags.join(" · ")}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>

      <section className="mb-8 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <Link
          href="/explore"
        className="block rounded-[1.5rem] bg-[#FBB929] px-6 py-4 text-center font-sans font-black text-[#2F2B28] shadow-[0_14px_28px_rgba(232,155,0,0.22)] transition-all hover:-translate-y-0.5 hover:bg-[#E89B00]"
        >
          {t("home.startExploring")}
        </Link>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="mb-2 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
            {t("home.submitCuriosity")}
          </div>
          <input
            value={topicSuggestion}
            onChange={(event) => setTopicSuggestion(event.target.value)}
            placeholder={t("explore.inputPlaceholder")}
            className="mb-3 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-sans text-gray-800 focus:border-goose-400 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
          />
          <button
            type="button"
            onClick={() => void handleSubmitSuggestion()}
            disabled={!topicSuggestion.trim()}
            className="w-full rounded-xl border border-goose-200 px-4 py-2 text-sm font-sans text-goose-700 transition-colors hover:bg-goose-50 disabled:opacity-50 dark:border-goose-700 dark:text-goose-300 dark:hover:bg-goose-900/20"
          >
            {t("general.confirm")}
          </button>
          <div className="mt-2 text-xs font-sans text-gray-500 dark:text-gray-400">
            {suggestionSaved ? t("home.submissionSaved") : t("home.submitCuriosityHint")}
          </div>
        </div>
      </section>

      {interestProfile.topTags.length > 0 && (
        <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <div className="mb-3 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
            {t("journey.recentFields")}
          </div>
          <div className="flex flex-wrap gap-2">
            {interestProfile.topTags.slice(0, 4).map((tag) => (
              <span
                key={tag.label}
                className="rounded-full bg-goose-50 px-3 py-1 text-sm font-sans text-goose-700 dark:bg-goose-900/20 dark:text-goose-300"
              >
                {tag.label} · {tag.count}
              </span>
            ))}
          </div>
        </section>
      )}

      {recentHistory.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-4 text-lg font-bold text-gray-700 dark:text-gray-200 font-sans">
            {t("home.recentReading")}
          </h2>
          <div className="space-y-3">
            {recentHistory.map((entry) => {
              const layer = getLayerByLevel(entry.currentLayer);
              return (
                <Link
                  key={entry.storyId}
                  href={`/reader?id=${entry.storyId}`}
                  className="block rounded-xl border border-gray-100 bg-white p-4 transition-all hover:border-goose-200 hover:shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:hover:border-goose-700"
                >
                  <div className="mb-1 font-bold text-gray-800 dark:text-gray-100">
                    {entry.title}
                  </div>
                  <div className="flex items-center gap-3 text-sm font-sans text-gray-500 dark:text-gray-400">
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

      {recentStories.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-bold text-gray-700 dark:text-gray-200 font-sans">
            {preferences.uiLanguage === "zh" ? "我的故事" : "My Stories"}
          </h2>
          <div className="space-y-3">
            {recentStories.map((story) => {
              const layer = getLayerByLevel(story.currentLayer);
              return (
                <Link
                  key={story.id}
                  href={`/reader?id=${story.id}`}
                  className="block rounded-xl border border-gray-100 bg-white p-4 transition-all hover:border-goose-200 hover:shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:hover:border-goose-700"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="mb-1 font-bold text-gray-800 dark:text-gray-100">
                        {story.title}
                      </div>
                      <div className="flex items-center gap-3 text-sm font-sans text-gray-500 dark:text-gray-400">
                        <span>
                          {layer.code} · {layer.readTimeLabel[preferences.uiLanguage]}
                        </span>
                        {story.isFavorited && (
                          <Heart size={16} weight="fill" className="text-[#E89B00]" />
                        )}
                      </div>
                    </div>
                    <div className="text-xs font-sans text-gray-400 dark:text-gray-500">
                      {formatRelativeTime(story.createdAt, preferences.uiLanguage)}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {recentStories.length === 0 && recentHistory.length === 0 && (
        <div className="py-12 text-center text-gray-400 dark:text-gray-500">
          <Image
            src="/brand/logo.png"
            alt="Goose Book"
            width={72}
            height={72}
            className="mx-auto mb-4 rounded-[1.5rem]"
          />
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
