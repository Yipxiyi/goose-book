"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkle } from "@phosphor-icons/react";
import { DailyDrift } from "@/components/home/DailyDrift";
import { GooseMessage } from "@/components/goose/GooseMessage";
import { AnimatedValue } from "@/components/shared/AnimatedValue";
import {
  buildDailyCuriosity,
  buildRabbitHoleRecommendations,
  generateDailyCuriosityWithAI,
  generateStoryShelves,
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
  const { llmConfig, narrativeStylePresets, preferences, t } =
    usePreferencesStore();
  const {
    dailyCuriosities,
    dailyDriftState,
    history,
    journal,
    loadDailyCuriosities,
    loadDailyDriftState,
    loadHistory,
    loadJournal,
    loadStories,
    loadTopicSubmissions,
    saveDailyCuriosityAction,
    saveDailyDriftStateAction,
    stories,
    topicSubmissions,
  } = useStoryStore();
  const [activeTopicId, setActiveTopicId] = useState<string>("");
  const [activeDailyId, setActiveDailyId] = useState("");
  const [dailyRefreshSalt, setDailyRefreshSalt] = useState("");
  const [isDailyRefreshing, setIsDailyRefreshing] = useState(false);
  const [dailyRefreshError, setDailyRefreshError] = useState("");
  const [isHomeDataLoaded, setIsHomeDataLoaded] = useState(false);
  const autoDailyRefreshRef = useRef("");

  useEffect(() => {
    void Promise.all([
      loadStories(),
      loadHistory(),
      loadJournal(),
      loadDailyCuriosities(),
      loadDailyDriftState(),
      loadTopicSubmissions(),
    ]).then(() => setIsHomeDataLoaded(true));
  }, [
    loadDailyCuriosities,
    loadDailyDriftState,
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
  const dailyBaseId = `${todayKey}:${storyLanguage}`;
  const todayDailyEntries = useMemo(
    () =>
      dailyCuriosities
        .filter(
          (entry) => entry.date === todayKey && entry.language === storyLanguage
        )
        .sort((left, right) => right.generatedAt.localeCompare(left.generatedAt)),
    [dailyCuriosities, storyLanguage, todayKey]
  );
  const refreshedDaily = todayDailyEntries.find(
    (entry) => entry.id !== dailyBaseId
  );
  const baseDaily = todayDailyEntries.find((entry) => entry.id === dailyBaseId);
  const hasRefreshedDailyToday = Boolean(refreshedDaily);

  const todaysDaily = useMemo(() => {
    if (dailyRefreshSalt) {
      return buildDailyCuriosity({
        journal,
        language: storyLanguage,
        salt: dailyRefreshSalt,
        stories,
        submissions: topicSubmissions,
      });
    }

    return (
      refreshedDaily ??
      baseDaily ??
      buildDailyCuriosity({
        journal,
        language: storyLanguage,
        stories,
        submissions: topicSubmissions,
      })
    );
  }, [
    baseDaily,
    dailyRefreshSalt,
    refreshedDaily,
    journal,
    storyLanguage,
    stories,
    topicSubmissions,
  ]);
  const todaysDriftState = dailyDriftState.find(
    (entry) => entry.date === todayKey && entry.dailyCuriosityId === todaysDaily.id
  );

  useEffect(() => {
    if (
      !preferences.dailyCuriosityAutoRefresh ||
      !isHomeDataLoaded ||
      !llmConfig?.apiKey ||
      hasRefreshedDailyToday
    ) {
      return;
    }

    const refreshKey = `${todayKey}:${storyLanguage}`;
    if (autoDailyRefreshRef.current === refreshKey) {
      return;
    }

    autoDailyRefreshRef.current = refreshKey;
    const salt = `auto-${todayKey}-${Date.now()}`;
    setIsDailyRefreshing(true);
    setDailyRefreshError("");

    void generateDailyCuriosityWithAI({
      config: llmConfig,
      journal,
      language: storyLanguage,
      salt,
      stories,
      submissions: topicSubmissions,
    })
      .then(async (generated) => {
        await saveDailyCuriosityAction(generated);
        setDailyRefreshSalt("");
        setActiveDailyId(generated.id);
        setActiveTopicId(generated.primaryTopicId);
      })
      .catch(() => {
        setDailyRefreshError(
          preferences.uiLanguage === "zh"
            ? "今日好奇自动生成暂时失败，已保留固定推荐。"
            : "Daily Curiosity could not auto-generate, so the stable recommendations remain."
        );
      })
      .finally(() => setIsDailyRefreshing(false));
  }, [
    isHomeDataLoaded,
    journal,
    llmConfig,
    hasRefreshedDailyToday,
    preferences.dailyCuriosityAutoRefresh,
    preferences.uiLanguage,
    saveDailyCuriosityAction,
    stories,
    storyLanguage,
    todayKey,
    topicSubmissions,
  ]);

  useEffect(() => {
    if (!dailyCuriosities.some((entry) => entry.id === todaysDaily.id)) {
      void saveDailyCuriosityAction(todaysDaily);
    }
    if (activeDailyId !== todaysDaily.id) {
      setActiveDailyId(todaysDaily.id);
      setActiveTopicId(
        todaysDriftState?.selectedTopicId ?? todaysDaily.primaryTopicId
      );
      return;
    }
    if (!activeTopicId) {
      setActiveTopicId(todaysDaily.primaryTopicId);
    }
  }, [
    activeDailyId,
    activeTopicId,
    dailyCuriosities,
    saveDailyCuriosityAction,
    todaysDaily,
    todaysDriftState?.selectedTopicId,
  ]);

  const activeDailyTopic =
    todaysDaily.topics.find((topic) => topic.id === activeTopicId) ??
    todaysDaily.topics[0];
  useEffect(() => {
    if (!activeTopicId || !activeDailyTopic) {
      return;
    }

    const openedTopicIds = Array.from(
      new Set([...(todaysDriftState?.openedTopicIds ?? []), activeTopicId])
    );
    if (
      todaysDriftState?.selectedTopicId === activeTopicId &&
      openedTopicIds.length === todaysDriftState.openedTopicIds.length
    ) {
      return;
    }

    void saveDailyDriftStateAction({
      id: `daily-drift-${todaysDaily.id}`,
      date: todayKey,
      dailyCuriosityId: todaysDaily.id,
      selectedTopicId: activeTopicId,
      openedTopicIds,
      updatedAt: new Date().toISOString(),
    });
  }, [
    activeDailyTopic,
    activeTopicId,
    saveDailyDriftStateAction,
    todayKey,
    todaysDaily.id,
    todaysDriftState?.openedTopicIds,
    todaysDriftState?.selectedTopicId,
  ]);
  const alternativeTopics = todaysDaily.topics.filter(
    (topic) => topic.id !== activeDailyTopic?.id
  );
  const recentHistory = history.slice(0, 3);
  const interestProfile = summarizeInterestProfile(journal, stories);
  const shelves = useMemo(() => generateStoryShelves(stories), [stories]);
  const explorationFeed = useMemo(() => {
    const [latest] = stories;
    if (!latest) {
      return [];
    }
    return buildRabbitHoleRecommendations(latest, stories, shelves, 5);
  }, [shelves, stories]);

  const handleDailyCuriosity = (daily: DailyCuriosity["topics"][number]) => {
    router.push(
      `/explore?topic=${encodeURIComponent(daily.topic)}&source=daily&tags=${daily.tags.join(",")}`
    );
  };

  const handleSwapDaily = async () => {
    if (isDailyRefreshing) {
      return;
    }

    const salt = `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setIsDailyRefreshing(true);
    setDailyRefreshError("");

    try {
      if (llmConfig?.apiKey) {
        const generated = await generateDailyCuriosityWithAI({
          config: llmConfig,
          journal,
          language: storyLanguage,
          salt,
          stories,
          submissions: topicSubmissions,
        });
        await saveDailyCuriosityAction(generated);
        setDailyRefreshSalt("");
        setActiveDailyId(generated.id);
        setActiveTopicId(generated.primaryTopicId);
        return;
      }

      setDailyRefreshSalt(salt);
    } catch {
      setDailyRefreshSalt(salt);
      setDailyRefreshError(
        preferences.uiLanguage === "zh"
          ? "API 生成暂时失败，已先为你换成本地推荐。"
          : "API generation failed, so Goose Book refreshed local recommendations instead."
      );
    } finally {
      setIsDailyRefreshing(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-8 md:hidden">
        <div>
          <div className="mb-4 flex items-center gap-3">
            <Image
              src="/brand/illustrations/reading-pose.png"
              alt="Goose Book reading illustration"
              width={72}
              height={72}
              className="h-16 w-16 rounded-[1.35rem] object-contain"
              priority
            />
            <div className="font-sans text-sm font-black uppercase tracking-[0.14em] text-[#E89B00]">
              {preferences.uiLanguage === "zh" ? "今日入口" : "Today"}
            </div>
          </div>
          <h1 className="mb-4 max-w-3xl text-4xl font-black leading-[0.95] text-[#2F2B28] dark:text-gray-100 md:text-6xl">
            {t("home.title")}
          </h1>
          <p className="max-w-2xl font-sans text-base font-black leading-7 text-[#7D746D] dark:text-gray-300 sm:text-xl sm:leading-8">
            {t("home.subtitle")}
          </p>
          <Link
            href="/explore"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] shadow-[0_14px_28px_rgba(232,155,0,0.22)] transition-all hover:-translate-y-0.5 hover:bg-[#E89B00] active:translate-y-0"
          >
            <Sparkle size={16} weight="fill" />
            {t("home.startJourney")}
          </Link>
        </div>
      </div>

      <section className="mb-8 hidden min-h-[calc(100dvh-10rem)] grid-cols-[19rem_minmax(0,1fr)_23rem] gap-5 md:grid xl:grid-cols-[21rem_minmax(0,1fr)_25rem]">
        <aside className="space-y-4">
          <div className="rounded-[1.35rem] border border-[#E8DED8] bg-white p-4 shadow-[0_10px_28px_rgba(47,43,40,0.05)] dark:border-gray-800 dark:bg-gray-900">
            <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
              {preferences.uiLanguage === "zh" ? "继续阅读" : "Continue Reading"}
            </div>
            {recentHistory.length > 0 ? (
              <div className="mt-4 space-y-3">
                {recentHistory.slice(0, 2).map((entry) => {
                  const layer = getLayerByLevel(entry.currentLayer);
                  return (
                    <Link
                      key={entry.storyId}
                      href={`/reader?id=${entry.storyId}`}
                      className="block rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800"
                    >
                      <div className="line-clamp-2 font-sans text-sm font-black leading-snug text-[#2F2B28] dark:text-gray-100">
                        {entry.title}
                      </div>
                      <div className="mt-2 font-sans text-xs font-bold text-[#7D746D] dark:text-gray-400">
                        {layer.code} · {layer.readTimeLabel[preferences.uiLanguage]}
                      </div>
                    </Link>
                  );
                })}
                <Link href="/library" className="gb-button-secondary w-full justify-center text-sm">
                  {preferences.uiLanguage === "zh" ? "打开书架" : "Open Library"}
                </Link>
              </div>
            ) : (
              <div className="mt-3">
                <GooseMessage tone="quiet">
                  {preferences.uiLanguage === "zh"
                    ? "还没有最近阅读。先生成一本故事书。"
                    : "No recent reading yet. Generate a story first."}
                </GooseMessage>
              </div>
            )}
          </div>

          {interestProfile.topTags.length > 0 && (
            <div className="rounded-[1.35rem] border border-[#E8DED8] bg-white p-4 shadow-[0_10px_28px_rgba(47,43,40,0.05)] dark:border-gray-800 dark:bg-gray-900">
              <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
                {preferences.uiLanguage === "zh" ? "兴趣线索" : "Interest Signals"}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {interestProfile.topTags.slice(0, 5).map((tag) => (
                  <span
                    key={tag.label}
                    className="rounded-full bg-goose-50 px-3 py-1 text-sm font-sans text-goose-700 dark:bg-goose-900/20 dark:text-goose-300"
                  >
                    {tag.label} · <AnimatedValue value={tag.count} />
                  </span>
                ))}
              </div>
            </div>
          )}
        </aside>

        <main className="min-w-0 rounded-[1.5rem] border border-[#E8DED8] bg-white p-6 shadow-[0_14px_34px_rgba(47,43,40,0.05)] dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-start gap-5">
            <div className="min-w-0 flex-1">
              <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
                {preferences.uiLanguage === "zh" ? "今日工作台" : "Today"}
              </div>
              <h1 className="mt-2 max-w-3xl text-4xl font-black leading-[0.98] text-[#2F2B28] dark:text-gray-100 xl:text-5xl">
                {t("home.title")}
              </h1>
              <p className="mt-3 max-w-2xl font-sans text-base font-black leading-7 text-[#7D746D] dark:text-gray-300">
                {t("home.subtitle")}
              </p>
            </div>
            <Image
              src="/brand/illustrations/reading-pose.png"
              alt="Goose Book reading illustration"
              width={150}
              height={150}
              className="hidden h-36 w-36 shrink-0 object-contain drop-shadow-[0_18px_28px_rgba(47,43,40,0.14)] xl:block"
              priority
            />
          </div>

          <div className="mt-8 grid gap-3 xl:grid-cols-2">
            {[
              ["/explore", preferences.uiLanguage === "zh" ? "生成故事" : "Generate Story", preferences.uiLanguage === "zh" ? "从一个问题开始。" : "Start from a question."],
              ["/workspace", preferences.uiLanguage === "zh" ? "继续写作" : "Continue Writing", preferences.uiLanguage === "zh" ? "回到长书创作空间。" : "Return to your writing room."],
              ["/workspace?new=1", preferences.uiLanguage === "zh" ? "开始新书" : "Start New Book", preferences.uiLanguage === "zh" ? "搭建章节、记忆与 Story Bible。" : "Shape chapters, memory, and Story Bible."],
              ["/goosehub", preferences.uiLanguage === "zh" ? "打开 GooseHub" : "Open GooseHub", preferences.uiLanguage === "zh" ? "浏览已发布故事。" : "Browse published books."],
            ].map(([href, title, copy], index) => (
              <Link
                key={href}
                href={href}
                className={`rounded-[1.15rem] border p-4 font-sans transition-colors ${
                  index === 0
                    ? "border-[#FBB929] bg-[#FFF5D6] text-[#2F2B28]"
                    : "border-[#E8DED8] bg-[#F6F1EE] text-[#2F2B28] hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                }`}
              >
                <div className="font-black">{title}</div>
                <div className="mt-1 text-sm font-bold leading-5 text-[#7D746D] dark:text-gray-400">
                  {copy}
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-6">
            <div className="mb-3 font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
              {preferences.uiLanguage === "zh" ? "相邻兔子洞" : "Nearby Rabbit Holes"}
            </div>
            {explorationFeed.length > 0 ? (
              <div className="grid gap-3 xl:grid-cols-3">
                {explorationFeed.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    href={
                      item.storyId
                        ? `/reader?id=${item.storyId}`
                        : `/explore?topic=${encodeURIComponent(item.topic)}&source=curiosity-link`
                    }
                    className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800"
                  >
                    <div className="line-clamp-1 font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                      {item.title}
                    </div>
                    <div className="mt-2 line-clamp-2 text-sm text-[#7D746D] dark:text-gray-400">
                      {item.description}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <GooseMessage tone="quiet" align="center">
                {preferences.uiLanguage === "zh"
                  ? "再读几本故事，Goose 就能把相邻主题摆上来。"
                  : "Read a few more stories and Goose will arrange nearby topics here."}
              </GooseMessage>
            )}
          </div>
        </main>

        <aside className="space-y-4">
          {activeDailyTopic && (
            <DailyDrift
              daily={todaysDaily}
              activeTopic={activeDailyTopic}
              alternatives={alternativeTopics}
              lang={preferences.uiLanguage}
              isRefreshing={isDailyRefreshing}
              refreshError={dailyRefreshError}
              onOpen={handleDailyCuriosity}
              onSwap={handleSwapDaily}
              onSelect={setActiveTopicId}
            />
          )}
          <div className="rounded-[1.35rem] border border-[#E8DED8] bg-white p-4 shadow-[0_10px_28px_rgba(47,43,40,0.05)] dark:border-gray-800 dark:bg-gray-900">
            <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
              GooseHub
            </div>
            <div className="mt-3 grid gap-2 font-sans text-sm font-bold text-[#7D746D] dark:text-gray-400">
              <Link href="/goosehub" className="rounded-2xl bg-[#F6F1EE] px-3 py-2 hover:text-[#2F2B28] dark:bg-gray-800 dark:hover:text-gray-100">
                {preferences.uiLanguage === "zh" ? "最新发布" : "Recently Published"}
              </Link>
              <Link href="/profile" className="rounded-2xl bg-[#F6F1EE] px-3 py-2 hover:text-[#2F2B28] dark:bg-gray-800 dark:hover:text-gray-100">
                {preferences.uiLanguage === "zh" ? "我的发布" : "My Publications"}
              </Link>
            </div>
          </div>
        </aside>
      </section>

      {recentHistory.length > 0 && (
        <section className="mb-7 sm:hidden">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-sans text-lg font-black text-[#2F2B28] dark:text-gray-100">
              {t("home.recentReading")}
            </h2>
            <Link
              href="/library"
              className="font-sans text-sm font-black text-[#E89B00]"
            >
              {preferences.uiLanguage === "zh" ? "全部" : "All"}
            </Link>
          </div>
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {recentHistory.map((entry) => {
              const layer = getLayerByLevel(entry.currentLayer);
              return (
                <Link
                  key={entry.storyId}
                  href={`/reader?id=${entry.storyId}`}
                  className="min-w-[16rem] rounded-[1.35rem] border border-[#E8DED8] bg-white p-4 shadow-[0_12px_28px_rgba(47,43,40,0.06)] dark:border-gray-700 dark:bg-gray-900"
                >
                  <div className="line-clamp-2 font-sans text-base font-black leading-tight text-[#2F2B28] dark:text-gray-100">
                    {entry.title}
                  </div>
                  <div className="mt-3 font-sans text-xs font-bold text-[#7D746D] dark:text-gray-400">
                    {layer.code} · {layer.readTimeLabel[preferences.uiLanguage]}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {activeDailyTopic && (
        <div className="mb-8 md:hidden">
          <DailyDrift
            daily={todaysDaily}
            activeTopic={activeDailyTopic}
            alternatives={alternativeTopics}
            lang={preferences.uiLanguage}
            isRefreshing={isDailyRefreshing}
            refreshError={dailyRefreshError}
            onOpen={handleDailyCuriosity}
            onSwap={handleSwapDaily}
            onSelect={setActiveTopicId}
          />
        </div>
      )}

      {interestProfile.topTags.length > 0 && (
        <section className="mb-8 rounded-[1.75rem] border border-[#E8DED8] bg-white p-5 shadow-[0_18px_38px_rgba(47,43,40,0.06)] dark:border-gray-700 dark:bg-gray-900 md:hidden">
          <div className="mb-4">
            <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              {preferences.uiLanguage === "zh" ? "兴趣线索" : "Interest Signals"}
            </div>
            <h2 className="mt-1 font-sans text-xl font-black text-[#2F2B28] dark:text-gray-100">
              {t("journey.recentFields")}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {interestProfile.topTags.slice(0, 4).map((tag) => (
              <span
                key={tag.label}
                className="rounded-full bg-goose-50 px-3 py-1 text-sm font-sans text-goose-700 dark:bg-goose-900/20 dark:text-goose-300"
              >
                {tag.label} · <AnimatedValue value={tag.count} />
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="mb-8 rounded-[1.75rem] border border-[#E8DED8] bg-white p-5 shadow-[0_18px_38px_rgba(47,43,40,0.06)] dark:border-gray-700 dark:bg-gray-900 md:hidden">
        <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              Exploration Feed
            </div>
            <h2 className="mt-1 font-sans text-xl font-black text-[#2F2B28] dark:text-gray-100">
              {preferences.uiLanguage === "zh" ? "安静的编辑部书架" : "A quiet editorial shelf"}
            </h2>
            <p className="mt-2 max-w-2xl text-sm font-sans leading-6 text-[#7D746D] dark:text-gray-400">
              {preferences.uiLanguage === "zh"
                ? "这里会根据你已生成、已阅读的故事和故事里的延伸问题，整理出下一批可能值得探索的主题。数据只来自当前 Goose Book 里的本地书架与阅读记录。"
                : "This shelf suggests nearby topics from your generated stories, reading history, and curiosity links. The data comes from your Goose Book shelves and reading records on this device."}
            </p>
          </div>
          <Link
            href="/library"
            className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[#E8DED8] px-4 py-2 font-sans text-sm font-black text-[#7D746D] transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:text-gray-300"
          >
            {preferences.uiLanguage === "zh" ? "打开书架" : "Open shelves"}
          </Link>
        </div>
        {explorationFeed.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {explorationFeed.map((item) => (
              <Link
                key={item.id}
                href={
                  item.storyId
                    ? `/reader?id=${item.storyId}`
                    : `/explore?topic=${encodeURIComponent(item.topic)}&source=curiosity-link`
                }
                className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800"
              >
                <div className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                  {item.title}
                </div>
                <div className="mt-2 line-clamp-2 text-sm text-[#7D746D] dark:text-gray-400">
                  {item.description}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <GooseMessage tone="quiet" align="center">
            {preferences.uiLanguage === "zh"
              ? "再读几本故事，Goose 就能把相邻的兔子洞摆上来。"
              : "Read a few more stories and Goose will arrange nearby rabbit holes here."}
          </GooseMessage>
        )}
      </section>

      {recentHistory.length > 0 && (
        <section className="mb-8 hidden rounded-[1.75rem] border border-[#E8DED8] bg-white p-5 shadow-[0_18px_38px_rgba(47,43,40,0.06)] dark:border-gray-700 dark:bg-gray-900 sm:block md:hidden">
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
                {preferences.uiLanguage === "zh" ? "继续阅读" : "Continue"}
              </div>
              <h2 className="mt-1 font-sans text-xl font-black text-[#2F2B28] dark:text-gray-100">
                {t("home.recentReading")}
              </h2>
            </div>
            <Link
              href="/library"
              className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[#E8DED8] px-4 py-2 font-sans text-sm font-black text-[#7D746D] transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:text-gray-300"
            >
              {preferences.uiLanguage === "zh" ? "全部故事" : "All stories"}
            </Link>
          </div>
          <div className="space-y-3">
            {recentHistory.map((entry) => {
              const layer = getLayerByLevel(entry.currentLayer);
              return (
                <Link
                  key={entry.storyId}
                  href={`/reader?id=${entry.storyId}`}
                  className="block rounded-[1.1rem] border border-[#E8DED8] bg-[#F6F1EE] p-4 transition-all hover:-translate-y-0.5 hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800"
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

      {stories.length === 0 && recentHistory.length === 0 && (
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
