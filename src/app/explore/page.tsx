"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowsClockwise, StopCircle } from "@phosphor-icons/react";
import { StreamingMarkdownRenderer } from "@/components/reader/StreamingMarkdownRenderer";
import { AnimatedValue } from "@/components/shared/AnimatedValue";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { StoryBookCard } from "@/components/story/StoryBookCard";
import { StoryCoverIconPicker } from "@/components/story/StoryCoverIconPicker";
import { NARRATIVE_STYLES, resolveStoryLanguage } from "@/constants";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import {
  LLMUsageTracker,
  StoryEngine,
  buildExploreInspirations,
  inferTopicTags,
} from "@/lib/services";
import { generateStoryCover } from "@/lib/services/coverGenerator";
import { LAYERS } from "@/constants";
import type { NarrativeStyle, Story, StoryCoverIcon } from "@/types";

type LayerSelection = "auto" | number;
type SourcePreview = {
  content: string;
  sourceSite: string;
  sourceTitle: string;
  sourceUrl: string;
};

export default function ExplorePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const generationAbortRef = useRef<AbortController | null>(null);

  const {
    narrativeStylePresets,
    preferences,
    setNarrativeStylePreference,
    t,
    llmConfig,
  } = usePreferencesStore();
  const {
    stories,
    isGenerating,
    generatingContent,
    setGenerating,
    appendGeneratingContent,
    setError,
    error,
    addStory,
    loadStories,
    loadShelves,
    shelves,
    updateStory,
    saveShelfAction,
    deleteStoryAction,
    setCurrentStory,
    recordVisit,
  } = useStoryStore();

  const { incrementStoriesRead } = usePreferencesStore();

  const [topic, setTopic] = useState(searchParams.get("topic") ?? "");
  const [additionalInstructions, setAdditionalInstructions] = useState("");
  const [manualSourceText, setManualSourceText] = useState("");
  const [importPreview, setImportPreview] = useState<SourcePreview | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [suggestedLayer, setSuggestedLayer] = useState<number | null>(null);
  const [suggestionReason, setSuggestionReason] = useState("");
  const [isAssessing, setIsAssessing] = useState(false);
  const [selectedLayer, setSelectedLayer] = useState<LayerSelection>("auto");
  const [selectedSectionId, setSelectedSectionId] = useState("new-story");
  const [showMobileAdvanced, setShowMobileAdvanced] = useState(false);
  const [inspirationSalt, setInspirationSalt] = useState("initial");
  const [isOffline, setIsOffline] = useState(false);
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editColorA, setEditColorA] = useState("#FBB929");
  const [editColorB, setEditColorB] = useState("#6BAA75");
  const [editIcon, setEditIcon] = useState<StoryCoverIcon>("book");
  const [shelfDialogStory, setShelfDialogStory] = useState<Story | null>(null);
  const [pendingStoryDelete, setPendingStoryDelete] = useState<Story | null>(
    null
  );

  const lang = preferences.uiLanguage;
  const storyLanguage = resolveStoryLanguage(
    preferences.storyLanguagePreference,
    preferences.uiLanguage
  );
  const inspirations = useMemo(
    () =>
      buildExploreInspirations({
        language: storyLanguage,
        salt: inspirationSalt,
        stories,
      }),
    [inspirationSalt, stories, storyLanguage]
  );
  const promptTemplates = useMemo(
    () =>
      lang === "zh"
        ? [
            {
              title: "解释概念",
              prompt:
                "请把这个主题写成一个适合普通读者阅读的知识故事：先用一个具体场景引入，再解释核心机制，最后给出一个容易记住的类比。避免教科书口吻。",
            },
            {
              title: "新闻故事",
              prompt:
                "请把这个主题转化成一篇有叙事感的新闻背景故事：先交代事件或现象为什么值得关注，再解释背后的历史、技术或社会机制，最后留下一个延伸问题。",
            },
            {
              title: "冷知识追问",
              prompt:
                "请从一个反直觉的冷知识角度切入这个主题：提出一个看似奇怪但真实的问题，用故事推进解释，并把结论写得像读完后会想分享给朋友。",
            },
          ]
        : [
            {
              title: "Explain idea",
              prompt:
                "Turn this topic into a knowledge story for a general reader: open with a concrete scene, explain the core mechanism, and end with a memorable analogy. Avoid textbook language.",
            },
            {
              title: "News story",
              prompt:
                "Turn this topic into a narrative news-background story: explain why the event or phenomenon matters, unpack the historical, technical, or social mechanism behind it, and end with one follow-up question.",
            },
            {
              title: "Fun fact",
              prompt:
                "Approach this topic through a counterintuitive fun-fact question. Use story momentum to explain the idea, and make the conclusion feel worth sharing with a friend.",
            },
          ],
    [lang]
  );
  const isUrlInput = /^https?:\/\//i.test(topic.trim());
  const userShelves = useMemo(
    () => shelves.filter((shelf) => shelf.generatedBy === "user"),
    [shelves]
  );
  const selectedStory = useMemo(
    () => stories.find((story) => story.id === selectedSectionId) ?? null,
    [selectedSectionId, stories]
  );
  const selectedStoryShelves = useMemo(() => {
    if (!selectedStory) {
      return [];
    }

    return userShelves.filter(
      (shelf) =>
        shelf.storyIds.includes(selectedStory.id) ||
        selectedStory.shelfIds?.includes(shelf.id)
    );
  }, [selectedStory, userShelves]);
  const shelfDialogJoinedShelfIds = useMemo(() => {
    if (!shelfDialogStory) {
      return new Set<string>();
    }

    return new Set(
      userShelves
        .filter(
          (shelf) =>
            shelf.storyIds.includes(shelfDialogStory.id) ||
            shelfDialogStory.shelfIds?.includes(shelf.id)
        )
        .map((shelf) => shelf.id)
    );
  }, [shelfDialogStory, userShelves]);

  // Auto-focus input
  useEffect(() => {
    inputRef.current?.focus();
    void Promise.all([loadStories(), loadShelves()]);
    return () => {
      // Clean up generating state on unmount
      setGenerating(false, "");
    };
  }, [loadShelves, loadStories, preferences.preferredDepth, setGenerating]);

  // Handle topic from URL
  useEffect(() => {
    const urlTopic = searchParams.get("topic");
    if (urlTopic && urlTopic !== topic) {
      setTopic(urlTopic);
      setSuggestedLayer(null);
      setImportPreview(null);
    }
  }, [searchParams, topic]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const syncOnlineState = () => setIsOffline(!window.navigator.onLine);
    syncOnlineState();
    window.addEventListener("online", syncOnlineState);
    window.addEventListener("offline", syncOnlineState);

    return () => {
      window.removeEventListener("online", syncOnlineState);
      window.removeEventListener("offline", syncOnlineState);
    };
  }, []);

  const importSource = async () => {
    if (!isUrlInput) {
      return null;
    }

    setIsImporting(true);
    setImportError("");

    try {
      const response = await fetch("/api/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: topic.trim(),
          manualText: manualSourceText.trim() || undefined,
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Import failed.");
      }

      setImportPreview(payload);
      return payload as SourcePreview;
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Import failed.");
      return null;
    } finally {
      setIsImporting(false);
    }
  };

  const handleAssessComplexity = async (
    sourcePreview?: SourcePreview | null,
    signal?: AbortSignal
  ) => {
    if (!topic.trim() || !llmConfig || isOffline) return;

    setIsAssessing(true);
    try {
      const imported =
        sourcePreview !== undefined
          ? sourcePreview
          : isUrlInput
          ? importPreview ?? (await importSource())
          : importPreview;
      if (isUrlInput && !imported) {
        return;
      }

      const engine = new StoryEngine(llmConfig, { signal });
      const result = await engine.assessComplexity(
        imported?.sourceTitle ?? topic.trim(),
        lang
      );
      setSuggestedLayer(result.layer);
      setSuggestionReason(result.reason);
      return result.layer;
    } catch {
      setSuggestedLayer(2);
      setSuggestionReason("");
      return 2;
    } finally {
      setIsAssessing(false);
    }
  };

  const handleSubmit = async () => {
    if (!topic.trim() || !llmConfig || isGenerating || isOffline) return;

    const abortController = new AbortController();
    generationAbortRef.current = abortController;
    setGenerating(true, "");
    setError(null);

    try {
      const engine = new StoryEngine(llmConfig, {
        signal: abortController.signal,
      });
      const imported = isUrlInput ? importPreview ?? (await importSource()) : importPreview;
      if (isUrlInput && !imported) {
        return;
      }
      const preferredLayer =
        selectedLayer === "auto"
          ? await handleAssessComplexity(imported, abortController.signal)
          : selectedLayer;
      const sourceType =
        (searchParams.get("source") as
          | "manual"
          | "link"
          | "daily"
          | "curiosity-link"
          | null) ?? (isUrlInput ? "link" : "manual");
      const parentStoryId = searchParams.get("parentStoryId") ?? undefined;
      const seedTags = (searchParams.get("tags") ?? "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      const previousFeedback = stories
        .filter((story) => story.topic.trim() === topic.trim())
        .flatMap((story) => story.feedback.map((feedback) => feedback.kind));
      const feedbackContext =
        previousFeedback.length > 0
          ? preferences.uiLanguage === "zh"
            ? `延续这个话题时，请注意历史反馈：${previousFeedback.join("、")}。`
            : `For this topic, account for prior feedback: ${previousFeedback.join(", ")}.`
          : "";
      const inferredTags = inferTopicTags(
        imported?.sourceTitle ?? topic.trim(),
        seedTags
      );
      const selectedStylePreset =
        narrativeStylePresets.find(
          (preset) => preset.id === preferences.narrativeStylePreference
        ) ?? null;
      const story = await engine.generateStory(
        {
          topic: imported?.sourceTitle ?? topic.trim(),
          language: storyLanguage,
          complexityLanguage: preferences.uiLanguage,
          narrativeStyle: preferences.narrativeStylePreference,
          customStyleName: selectedStylePreset?.name,
          customStylePromptInstruction:
            selectedStylePreset?.promptInstruction,
          customStyleExamples: selectedStylePreset?.examples,
          sourceMaterial: imported?.content,
          sourceSite: imported?.sourceSite,
          sourceTitle: imported?.sourceTitle,
          sourceUrl: imported?.sourceUrl,
          extraInstructions:
            [additionalInstructions.trim(), feedbackContext]
              .filter(Boolean)
              .join("\n") || undefined,
          preferredLayer,
          sourceType,
          parentStoryId,
          seedTags: inferredTags,
        },
        undefined,
        appendGeneratingContent
      );

      await addStory(story);
      if (story.tokenUsage) {
        await LLMUsageTracker.record({
          config: llmConfig,
          storyId: story.id,
          layerLevel: story.currentLayer,
          mode: "story",
          inputTokens: story.tokenUsage.inputTokens,
          outputTokens: story.tokenUsage.outputTokens,
          inputText: topic.trim(),
          outputText: story.layers[0]?.content,
        });
      }
      setCurrentStory(story);
      await recordVisit(story);
      incrementStoriesRead();
      setSelectedSectionId(story.id);
      setSuggestedLayer(null);
      setTopic("");
      setImportPreview(null);
      router.push(`/reader?id=${story.id}`);
    } catch (err) {
      if (abortController.signal.aborted) {
        setError(null);
        return;
      }
      setError(
        err instanceof Error ? err.message : "Failed to generate story"
      );
    } finally {
      if (generationAbortRef.current === abortController) {
        generationAbortRef.current = null;
      }
      setGenerating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const handleCancelGeneration = () => {
    generationAbortRef.current?.abort();
    generationAbortRef.current = null;
    setGenerating(false, "");
  };

  const handleApplyPromptTemplate = (prompt: string) => {
    setAdditionalInstructions((value) =>
      value.trim() ? `${value.trim()}\n\n${prompt}` : prompt
    );
  };

  const handleOpenStoryEditor = (story: Story) => {
    const cover = story.cover ?? generateStoryCover(story);
    setEditingStory(story);
    setEditTitle(story.title);
    setEditColorA(cover.palette[0] ?? "#FBB929");
    setEditColorB(cover.palette[1] ?? "#6BAA75");
    setEditIcon(cover.icon);
  };

  const handleSaveStoryDetails = async () => {
    if (!editingStory || !editTitle.trim()) {
      return;
    }

    const cover = editingStory.cover ?? generateStoryCover(editingStory);
    await updateStory({
      ...editingStory,
      title: editTitle.trim(),
      cover: {
        ...cover,
        palette: [editColorA, editColorB],
        icon: editIcon,
      },
      updatedAt: new Date().toISOString(),
    });
    setEditingStory(null);
  };

  const handleAddStoryToShelf = async (story: Story, shelfId: string) => {
    const shelf = userShelves.find((item) => item.id === shelfId);
    if (!shelf) {
      return;
    }

    const now = new Date().toISOString();
    await saveShelfAction({
      ...shelf,
      storyIds: Array.from(new Set([...shelf.storyIds, story.id])),
      updatedAt: now,
    });
    await updateStory({
      ...story,
      shelfIds: Array.from(new Set([...(story.shelfIds ?? []), shelfId])),
      updatedAt: now,
    });
    setShelfDialogStory(null);
  };

  const handleRequestDeleteStory = (story: Story) => {
    setPendingStoryDelete(story);
  };

  const handleConfirmDeleteStory = async () => {
    if (!pendingStoryDelete) {
      return;
    }

    const story = pendingStoryDelete;
    setPendingStoryDelete(null);
    await deleteStoryAction(story.id);
    if (selectedSectionId === story.id) {
      setSelectedSectionId("new-story");
    }
    if (editingStory?.id === story.id) {
      setEditingStory(null);
    }
    if (shelfDialogStory?.id === story.id) {
      setShelfDialogStory(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <h1 className="max-w-3xl text-3xl font-black leading-tight text-[#2F2B28] dark:text-warm-50 md:text-5xl">
          {t("explore.title")}
        </h1>
      </div>

      <div className="grid gap-7 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block lg:self-start">
          <section className="rounded-[1.35rem] border border-[#E8DED8] bg-white p-4 shadow-[0_10px_26px_rgba(47,43,40,0.05)] dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between gap-3">
              <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
                {lang === "zh" ? "灵感" : "Inspiration"}
              </div>
              <button
                type="button"
                onClick={() => setInspirationSalt(`manual-${Date.now()}`)}
                className="gb-focus-ring inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8DED8] bg-[#F6F1EE] text-[#7D746D] transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                aria-label={lang === "zh" ? "刷新灵感" : "Refresh inspiration"}
              >
                <ArrowsClockwise size={16} weight="bold" />
              </button>
            </div>
            <div className="mt-3 grid gap-2">
              {inspirations.map((inspiration) => (
                <button
                  key={inspiration.id}
                  type="button"
                  onClick={() => {
                    setTopic(inspiration.topic);
                    setSuggestedLayer(null);
                    setSelectedSectionId("new-story");
                  }}
                  className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-3 py-2 text-left font-sans text-sm font-bold text-[#2F2B28] transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                >
                  <span className="line-clamp-2">{inspiration.topic}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-[1.35rem] border border-[#E8DED8] bg-white p-4 shadow-[0_10px_26px_rgba(47,43,40,0.05)] dark:border-gray-800 dark:bg-gray-900">
            <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
              {lang === "zh" ? "最近探索" : "Recent Prompts"}
            </div>
            <div className="mt-3 grid gap-2">
              {stories.slice(0, 3).length > 0 ? (
                stories.slice(0, 3).map((story) => (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => {
                      setTopic(story.topic);
                      setSelectedSectionId("new-story");
                    }}
                    className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-3 py-2 text-left font-sans text-sm font-bold text-[#2F2B28] transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  >
                    <span className="line-clamp-2">{story.topic}</span>
                  </button>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-[#E8DED8] px-3 py-3 font-sans text-sm font-bold text-[#7D746D] dark:border-gray-700 dark:text-gray-400">
                  {lang === "zh" ? "生成后会显示最近主题。" : "Recent topics appear after generation."}
                </div>
              )}
            </div>
            <Link
              href="/library"
              className="mt-3 inline-flex w-full justify-center rounded-2xl border border-[#E8DED8] px-3 py-2 font-sans text-sm font-black text-[#7D746D] transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:text-gray-300"
            >
              {lang === "zh" ? "管理图书" : "Manage books"}
            </Link>
          </section>
        </aside>

        <main className="min-w-0">
          {selectedStory && selectedSectionId !== "new-story" && (
            <section className="mb-6 rounded-[2rem] border border-[#E8DED8] bg-white p-6 shadow-[0_20px_44px_rgba(47,43,40,0.08)] dark:border-gray-700 dark:bg-gray-800">
              <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-5">
                <StoryBookCard story={selectedStory} selected compactOnly />
                <div className="min-w-0">
                  <div className="mb-2 text-sm font-sans font-semibold text-[#7D746D] dark:text-gray-400">
                    {lang === "zh" ? "故事信息" : "Story info"}
                  </div>
                  <h2 className="text-xl font-black leading-tight text-[#2F2B28] dark:text-gray-100 sm:text-2xl">
                    {selectedStory.title}
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2 text-sm font-sans text-[#7D746D] dark:text-gray-300">
                    <span>{selectedStory.topic}</span>
                    <span>·</span>
                    <span>{LAYERS[selectedStory.currentLayer - 1]?.code}</span>
                    <span>·</span>
                    <span>
                      {Math.round((selectedStory.readProgress ?? 0) * 100)}%
                    </span>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <StoryDetailMetric
                      label={lang === "zh" ? "生成时间" : "Generated"}
                      value={new Date(selectedStory.createdAt).toLocaleString(
                        lang === "zh" ? "zh-CN" : "en-US",
                        {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    />
                    <StoryDetailMetric
                      label={lang === "zh" ? "Token 消耗" : "Token Usage"}
                      value={
                        selectedStory.tokenUsage?.totalTokens
                          ? `${selectedStory.tokenUsage.totalTokens.toLocaleString()} tokens`
                          : lang === "zh"
                          ? "暂无记录"
                          : "No record"
                      }
                    />
                    <StoryDetailMetric
                      label={lang === "zh" ? "阅读时长" : "Read Time"}
                      value={
                        selectedStory.estimatedReadTime >= 60
                          ? `${Math.round(
                              selectedStory.estimatedReadTime / 60
                            )} ${lang === "zh" ? "分钟" : "min"}`
                          : `${selectedStory.estimatedReadTime} ${
                              lang === "zh" ? "秒" : "sec"
                            }`
                      }
                    />
                    <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-900">
                      <div className="font-sans text-xs font-black uppercase tracking-[0.12em] text-[#7D746D] dark:text-gray-400">
                        {lang === "zh" ? "所属书架" : "Shelves"}
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="line-clamp-2 min-w-0 font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                          {selectedStoryShelves.length > 0
                            ? selectedStoryShelves
                                .map((shelf) => shelf.title)
                                .join("、")
                            : lang === "zh"
                            ? "未加入书架"
                            : "Not on a shelf"}
                        </div>
                        <button
                          type="button"
                          onClick={() => setShelfDialogStory(selectedStory)}
                          className="shrink-0 rounded-full border border-[#FBB929]/70 bg-white px-3 py-1 font-sans text-xs font-black text-[#2F2B28] transition-colors hover:bg-[#FFF5D6] dark:border-[#FBB929]/50 dark:bg-gray-800 dark:text-gray-100"
                        >
                          {lang === "zh" ? "选择" : "Choose"}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        router.push(`/reader?id=${selectedStory.id}`)
                      }
                      className="rounded-2xl bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] shadow-[0_10px_22px_rgba(232,155,0,0.2)] transition-all hover:-translate-y-0.5 hover:bg-[#E89B00] active:translate-y-0"
                    >
                      {lang === "zh" ? "进入阅读器" : "Open Reader"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        router.push(`/workspace?storyId=${selectedStory.id}`)
                      }
                      className="rounded-2xl bg-[#2F2B28] px-5 py-3 font-sans text-sm font-black text-white shadow-[0_10px_22px_rgba(47,43,40,0.16)] transition-all hover:-translate-y-0.5 hover:bg-[#3B352F] active:translate-y-0 dark:bg-gray-100 dark:text-gray-950"
                    >
                      {lang === "zh" ? "编辑故事" : "Edit Story"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenStoryEditor(selectedStory)}
                      className="rounded-2xl border border-[#E8DED8] bg-white px-5 py-3 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                    >
                      {lang === "zh" ? "封面信息" : "Cover Details"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequestDeleteStory(selectedStory)}
                      className="gb-button-danger px-5 py-3"
                    >
                      {lang === "zh" ? "删除图书" : "Delete Book"}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {selectedSectionId === "new-story" && (
            <>
      {/* Input */}
      <div className="relative mb-6">
          <textarea
          ref={inputRef}
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            setSuggestedLayer(null);
            setImportPreview(null);
            setImportError("");
          }}
          onKeyDown={handleKeyDown}
          placeholder={t("explore.inputPlaceholder")}
            className="min-h-32 w-full resize-y rounded-[1.75rem] border-2 border-[#E8DED8] bg-white px-5 py-4 font-sans text-lg leading-7 text-[#2F2B28] shadow-[0_14px_34px_rgba(47,43,40,0.06)] transition-colors focus:border-[#FBB929] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          disabled={isGenerating}
        />
      </div>

      <div className="mb-6 space-y-3 sm:hidden">
        <div className="grid gap-2">
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={!topic.trim() || !llmConfig || isGenerating || isAssessing || isOffline}
            className="w-full rounded-2xl bg-[#FBB929] px-6 py-4 font-sans text-base font-black text-[#2F2B28] shadow-[0_12px_24px_rgba(232,155,0,0.22)] transition-colors hover:bg-[#E89B00] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGenerating
              ? t("explore.generating")
              : isAssessing || isImporting
              ? lang === "zh"
                ? isImporting
                  ? "导入中..."
                  : "评估中..."
                : isImporting
                ? "Importing..."
                : "Assessing..."
              : selectedLayer === "auto"
              ? lang === "zh"
                ? "生成故事"
                : "Generate Story"
              : lang === "zh"
              ? `生成 ${LAYERS[selectedLayer - 1].code}`
              : `Generate ${LAYERS[selectedLayer - 1].code}`}
          </button>
          {isGenerating && (
            <button
              type="button"
              onClick={handleCancelGeneration}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#E8DED8] bg-white px-6 py-4 font-sans text-base font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            >
              <StopCircle size={18} weight="bold" />
              {lang === "zh" ? "暂停生成" : "Stop generation"}
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setShowMobileAdvanced((value) => !value)}
            className="rounded-2xl border border-[#E8DED8] bg-white px-4 py-3 font-sans text-sm font-black text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            {lang === "zh" ? "高级设置" : "Advanced"}
          </button>
          <button
            type="button"
            onClick={() =>
              router.push(
                topic.trim()
                  ? `/workspace?new=1&idea=${encodeURIComponent(topic.trim())}`
                  : "/workspace?new=1"
              )
            }
            className="rounded-2xl border border-[#E8DED8] bg-white px-4 py-3 font-sans text-sm font-black text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            {lang === "zh" ? "写一本书" : "Write a Book"}
          </button>
        </div>
        {showMobileAdvanced && (
          <div className="rounded-[1.35rem] border border-[#E8DED8] bg-white p-4 shadow-[0_12px_28px_rgba(47,43,40,0.06)] dark:border-gray-700 dark:bg-gray-900">
            <label className="block">
              <span className="font-sans text-xs font-black uppercase tracking-[0.12em] text-[#7D746D]">
                {lang === "zh" ? "生成层级" : "Layer"}
              </span>
              <select
                value={selectedLayer}
                onChange={(event) =>
                  setSelectedLayer(
                    event.target.value === "auto"
                      ? "auto"
                      : Number(event.target.value)
                  )
                }
                className="gb-select mt-2 w-full"
              >
                <option value="auto">
                  {lang === "zh" ? "Auto 自动" : "Auto"}
                </option>
                {LAYERS.map((layer) => (
                  <option key={layer.level} value={layer.level}>
                    {layer.code}
                  </option>
                ))}
              </select>
            </label>
            {isUrlInput && (
              <label className="mt-4 block">
                <span className="font-sans text-xs font-black uppercase tracking-[0.12em] text-[#7D746D]">
                  {lang === "zh" ? "链接兜底正文" : "Fallback text"}
                </span>
                <textarea
                  value={manualSourceText}
                  onChange={(event) => setManualSourceText(event.target.value)}
                  placeholder={
                    lang === "zh"
                      ? "如果抓取失败，可在这里粘贴正文。"
                      : "If fetching fails, paste article text here."
                  }
                  className="mt-2 h-24 w-full rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                />
              </label>
            )}
            <label className="mt-4 block">
              <span className="font-sans text-xs font-black uppercase tracking-[0.12em] text-[#7D746D]">
                {lang === "zh" ? "补充要求" : "Guidance"}
              </span>
              <div className="mt-2 grid gap-2">
                {promptTemplates.map((template) => (
                  <button
                    key={template.title}
                    type="button"
                    onClick={() => handleApplyPromptTemplate(template.prompt)}
                    className="rounded-2xl border border-[#E8DED8] bg-white px-3 py-2 text-left font-sans text-xs font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                  >
                    {template.title}
                  </button>
                ))}
              </div>
              <textarea
                value={additionalInstructions}
                onChange={(event) =>
                  setAdditionalInstructions(event.target.value)
                }
                placeholder={
                  lang === "zh"
                    ? "语气、角度、重点，可以留空。"
                    : "Tone, angle, or emphasis. Optional."
                }
                className="mt-2 h-24 w-full rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
          </div>
        )}
      </div>

      {isOffline && (
        <div className="mb-6 rounded-xl border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-800/30 dark:bg-yellow-900/20">
          <p className="text-sm font-sans text-yellow-800 dark:text-yellow-300">
            {lang === "zh"
              ? "当前处于离线状态，已缓存的故事仍可阅读，但新的故事生成、链接导入和云同步需要恢复网络后继续。"
              : "You are offline. Cached stories remain readable, but new story generation, link import, and cloud sync resume after the network returns."}
          </p>
        </div>
      )}

      {isUrlInput && (
        <div className="mb-6 hidden rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800 sm:block">
          <div className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
            {lang === "zh" ? "从链接生成故事" : "Generate from link"}
          </div>
          <textarea
            value={manualSourceText}
            onChange={(event) => setManualSourceText(event.target.value)}
            placeholder={
              lang === "zh"
                ? "如果抓取失败，可在这里粘贴正文作为兜底。"
                : "If fetching fails, paste the article text here as a fallback."
            }
            className="mb-3 h-28 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-sans text-gray-800 focus:border-goose-400 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
          />
          {importPreview && (
            <div className="rounded-lg bg-goose-50 p-3 text-sm text-gray-700 dark:bg-goose-900/20 dark:text-gray-200">
              <div className="font-semibold">{importPreview.sourceTitle}</div>
              <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {importPreview.sourceSite}
              </div>
              <div className="mt-2 line-clamp-4">
                {importPreview.content}
              </div>
            </div>
          )}
          {importError && (
            <div className="mt-3 text-sm text-red-600 dark:text-red-400">
              {importError}
            </div>
          )}
        </div>
      )}

      <details className="mb-6 hidden rounded-[1.35rem] border border-[#E8DED8] bg-white p-4 font-sans shadow-[0_10px_24px_rgba(47,43,40,0.04)] dark:border-gray-700 dark:bg-gray-900 sm:block">
        <summary className="cursor-pointer list-none text-sm font-black text-[#2F2B28] dark:text-gray-100">
          {lang === "zh" ? "高级生成设置" : "Advanced generation settings"}
        </summary>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <label className="block">
            <span className="font-sans text-xs font-black uppercase tracking-[0.12em] text-[#7D746D]">
              {lang === "zh" ? "生成层级" : "Layer"}
            </span>
            <select
              value={selectedLayer}
              onChange={(event) =>
                setSelectedLayer(
                  event.target.value === "auto"
                    ? "auto"
                    : Number(event.target.value)
                )
              }
              className="gb-select mt-2 w-full"
            >
              <option value="auto">
                {lang === "zh" ? "Auto 自动" : "Auto"}
              </option>
              {LAYERS.map((layer) => (
                <option key={layer.level} value={layer.level}>
                  {layer.code}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-sans text-xs font-black uppercase tracking-[0.12em] text-[#7D746D]">
              {lang === "zh" ? "文体" : "Narrative style"}
            </span>
            <select
              value={preferences.narrativeStylePreference ?? "auto"}
              onChange={(event) =>
                setNarrativeStylePreference(
                  event.target.value === "auto"
                    ? undefined
                    : (event.target.value as NarrativeStyle)
                )
              }
              className="gb-select mt-2 w-full"
            >
              <option value="auto">{lang === "zh" ? "自动" : "Auto"}</option>
              {NARRATIVE_STYLES.map((style) => (
                <option key={style.id} value={style.id}>
                  {style.name[lang]}
                </option>
              ))}
              {narrativeStylePresets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-sans text-xs font-black uppercase tracking-[0.12em] text-[#7D746D]">
              {lang === "zh" ? "补充要求" : "Guidance"}
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {promptTemplates.map((template) => (
                <button
                  key={template.title}
                  type="button"
                  onClick={() => handleApplyPromptTemplate(template.prompt)}
                  className="rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-3 py-1.5 font-sans text-xs font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                >
                  {template.title}
                </button>
              ))}
            </div>
            <textarea
              value={additionalInstructions}
              onChange={(event) => setAdditionalInstructions(event.target.value)}
              placeholder={
                lang === "zh"
                  ? "语气、角度、重点，可以留空。"
                  : "Tone, angle, or emphasis. Optional."
              }
              className="mt-2 h-24 w-full rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </label>
        </div>
      </details>

      {/* Layer suggestion */}
      {suggestedLayer && !isGenerating && selectedLayer === "auto" && (
        <div className="mb-6 p-4 bg-goose-50 dark:bg-goose-900/20 rounded-xl border border-goose-200 dark:border-goose-800/30 fade-in">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-sm font-sans text-goose-700 dark:text-goose-400">
                {t("reader.recommended")}：
              </span>
              <span className="font-bold text-goose-800 dark:text-goose-300">
                {LAYERS[suggestedLayer - 1].code}
              </span>
              <span className="text-sm text-gray-500 ml-2">
                ({LAYERS[suggestedLayer - 1].readTimeLabel[lang]})
              </span>
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400 font-sans">
              {suggestionReason}
            </span>
          </div>

        </div>
      )}

      {/* Action buttons */}
      <div className="mb-6 hidden space-y-2 sm:block">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-stretch">
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={!topic.trim() || !llmConfig || isGenerating || isAssessing || isOffline}
            className="flex-1 rounded-2xl bg-[#FBB929] px-6 py-3 font-sans font-black text-[#2F2B28] shadow-[0_12px_24px_rgba(232,155,0,0.18)] transition-colors hover:bg-[#E89B00] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGenerating
            ? t("explore.generating")
            : isAssessing || isImporting
            ? lang === "zh"
              ? isImporting
                ? "导入中..."
                : "评估中..."
              : isImporting
              ? "Importing..."
              : "Assessing..."
            : selectedLayer === "auto"
            ? lang === "zh"
              ? "自动评估并生成故事"
              : "Auto-pick and generate"
            : lang === "zh"
            ? `生成 ${LAYERS[selectedLayer - 1].code} 故事`
            : `Generate ${LAYERS[selectedLayer - 1].code} Story`}
          </button>
          {isGenerating && (
            <button
              type="button"
              onClick={handleCancelGeneration}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#E8DED8] bg-white px-6 py-3 font-sans font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            >
              <StopCircle size={18} weight="bold" />
              {lang === "zh" ? "暂停" : "Stop"}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              router.push(
                topic.trim()
                  ? `/workspace?new=1&idea=${encodeURIComponent(topic.trim())}`
                  : "/workspace?new=1"
              )
            }
            className="rounded-2xl border border-[#E8DED8] bg-white px-6 py-3 font-sans font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            {lang === "zh" ? "进阶创作" : "Advanced Creation"}
          </button>
        </div>
        <p className="px-1 font-sans text-xs font-bold leading-5 text-[#7D746D] dark:text-gray-400">
          {lang === "zh"
            ? "故思书会自动理解你的好奇心，评估适合的创作层级与文体，并生成对应故事。你也可以自定义设置，或进入进阶写作，获得更完整的创作体验。"
            : "Goose Book can understand your curiosity, estimate a fitting depth and style, then generate the matching story. You can customize the settings or enter advanced writing for a fuller creation flow."}
        </p>
      </div>

      {/* No API key warning */}
      {!llmConfig && (
        <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-800/30">
          <p className="text-sm text-yellow-800 dark:text-yellow-300 font-sans">
            {lang === "zh"
              ? "请先在设置页创建并激活一个 API Profile 才能生成故事。"
              : "Create and activate an API profile in Settings before generating a story."}
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800/30">
          <p className="text-sm text-red-800 dark:text-red-300 font-sans">{error}</p>
        </div>
      )}

      {/* Streaming preview */}
      {isGenerating && generatingContent && (
        <div className="mb-6 p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <StreamingMarkdownRenderer
            markdown={generatingContent}
            streaming
            className="story-content text-base leading-relaxed"
          />
        </div>
      )}

            </>
          )}
        </main>
      </div>

      {editingStory && (
        <div className="fixed inset-0 z-50 flex min-h-[100dvh] items-center justify-center overflow-y-auto bg-[#2F2B28]/45 px-3 py-3 backdrop-blur-sm sm:px-4 sm:py-6">
          <div className="max-h-[calc(100dvh-1.5rem)] w-full max-w-[min(42rem,calc(100vw-1.5rem))] overflow-y-auto rounded-[2rem] border border-[#E8DED8] bg-white p-5 shadow-[0_28px_80px_rgba(47,43,40,0.22)] dark:border-gray-700 dark:bg-gray-900 sm:max-h-[calc(100dvh-3rem)] sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
                  {lang === "zh" ? "编辑图书" : "Edit Book"}
                </div>
                <h2 className="mt-2 font-sans text-2xl font-black text-[#2F2B28] dark:text-gray-100">
                  {lang === "zh" ? "封面与信息" : "Cover and Details"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingStory(null)}
                className="rounded-full border border-[#E8DED8] px-3 py-1.5 font-sans text-sm font-black text-[#7D746D] hover:border-[#FBB929] dark:border-gray-700 dark:text-gray-300"
              >
                {lang === "zh" ? "关闭" : "Close"}
              </button>
            </div>

            <div className="mt-6 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 md:grid-cols-[9rem_minmax(0,1fr)] md:gap-6">
              <StoryBookCard
                story={{
                  ...editingStory,
                  title: editTitle || editingStory.title,
                  cover: {
                    ...(editingStory.cover ?? generateStoryCover(editingStory)),
                    palette: [editColorA, editColorB],
                    icon: editIcon,
                  },
                }}
                selected
                compactOnly
              />
              <div className="space-y-5">
                <label className="block">
                  <span className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                    {lang === "zh" ? "图书名字" : "Book Name"}
                  </span>
                  <input
                    value={editTitle}
                    onChange={(event) => setEditTitle(event.target.value)}
                    className="mt-2 w-full rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  />
                </label>

                <div>
                  <div className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                    {lang === "zh" ? "封面渐变颜色" : "Cover Gradient"}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    <label className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800">
                      <span className="block font-sans text-xs font-bold text-[#7D746D]">
                        {lang === "zh" ? "颜色一" : "Color 1"}
                      </span>
                      <input
                        type="color"
                        value={editColorA}
                        onChange={(event) => setEditColorA(event.target.value)}
                        className="mt-2 h-10 w-full cursor-pointer rounded-xl border-0 bg-transparent p-0"
                      />
                    </label>
                    <label className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800">
                      <span className="block font-sans text-xs font-bold text-[#7D746D]">
                        {lang === "zh" ? "颜色二" : "Color 2"}
                      </span>
                      <input
                        type="color"
                        value={editColorB}
                        onChange={(event) => setEditColorB(event.target.value)}
                        className="mt-2 h-10 w-full cursor-pointer rounded-xl border-0 bg-transparent p-0"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <div className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                    {lang === "zh" ? "封面 Icon" : "Cover Icon"}
                  </div>
                  <div className="mt-2 max-h-48 overflow-y-auto rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800">
                    <StoryCoverIconPicker
                      value={editIcon}
                      onChange={setEditIcon}
                      lang={lang}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingStory(null)}
                className="rounded-2xl border border-[#E8DED8] px-5 py-3 font-sans text-sm font-black text-[#7D746D] hover:border-[#FBB929] dark:border-gray-700 dark:text-gray-300"
              >
                {lang === "zh" ? "取消" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={() => void handleSaveStoryDetails()}
                disabled={!editTitle.trim()}
                className="rounded-2xl bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] shadow-[0_10px_22px_rgba(232,155,0,0.2)] transition-colors hover:bg-[#E89B00] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {lang === "zh" ? "保存" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {shelfDialogStory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2F2B28]/45 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[2rem] border border-[#E8DED8] bg-white p-6 shadow-[0_28px_80px_rgba(47,43,40,0.22)] dark:border-gray-700 dark:bg-gray-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
                  {lang === "zh" ? "选择书架" : "Choose Shelf"}
                </div>
                <h2 className="mt-2 font-sans text-2xl font-black text-[#2F2B28] dark:text-gray-100">
                  {shelfDialogStory.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShelfDialogStory(null)}
                className="rounded-full border border-[#E8DED8] px-3 py-1.5 font-sans text-sm font-black text-[#7D746D] hover:border-[#FBB929] dark:border-gray-700 dark:text-gray-300"
              >
                {lang === "zh" ? "关闭" : "Close"}
              </button>
            </div>

            <div className="mt-5 grid gap-3">
              {userShelves.length > 0 ? (
                userShelves.map((shelf) => {
                  const joined = shelfDialogJoinedShelfIds.has(shelf.id);
                  return (
                    <button
                      key={shelf.id}
                      type="button"
                      onClick={() =>
                        joined
                          ? undefined
                          : void handleAddStoryToShelf(shelfDialogStory, shelf.id)
                      }
                      disabled={joined}
                      className={`rounded-2xl border p-4 text-left font-sans transition-all ${
                        joined
                          ? "border-[#FBB929] bg-[#FFF5D6] text-[#2F2B28]"
                          : "border-[#E8DED8] bg-[#F6F1EE] text-[#2F2B28] hover:-translate-y-0.5 hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                      }`}
                    >
                      <span className="block font-black">{shelf.title}</span>
                      <span className="mt-1 block text-xs font-bold text-[#7D746D] dark:text-gray-400">
                        {joined
                          ? lang === "zh"
                            ? "已加入"
                            : "Already added"
                          : lang === "zh"
                          ? "加入这个书架"
                          : "Add to this shelf"}
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="rounded-2xl border border-dashed border-[#E8DED8] bg-[#F6F1EE] p-5 text-sm font-sans font-bold text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                  {lang === "zh"
                    ? "还没有自定义书架。先到书架页里创建一个书架。"
                    : "No custom shelves yet. Create one on the Shelves page first."}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(pendingStoryDelete)}
        title={lang === "zh" ? "删除图书" : "Delete Book"}
        description={
          pendingStoryDelete
            ? lang === "zh"
              ? `确定要删除《${pendingStoryDelete.title}》吗？这个操作不会删除你的自定义书架。`
              : `Delete "${pendingStoryDelete.title}"? Your custom shelves will remain.`
            : ""
        }
        confirmLabel={lang === "zh" ? "删除" : "Delete"}
        cancelLabel={lang === "zh" ? "取消" : "Cancel"}
        tone="danger"
        onConfirm={() => void handleConfirmDeleteStory()}
        onCancel={() => setPendingStoryDelete(null)}
      />
    </div>
  );
}

function StoryDetailMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-900">
      <div className="font-sans text-xs font-black uppercase tracking-[0.12em] text-[#7D746D] dark:text-gray-400">
        {label}
      </div>
      <div className="mt-1 line-clamp-2 font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
        <AnimatedValue value={value} />
      </div>
    </div>
  );
}

function PaginationControls({
  lang,
  page,
  totalPages,
  onPrevious,
  onNext,
}: {
  lang: "zh" | "en";
  page: number;
  totalPages: number;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-full border border-[#E8DED8] bg-white/80 px-2 py-1.5 font-sans text-xs font-black text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
      <button
        type="button"
        onClick={onPrevious}
        disabled={page <= 1}
        className="rounded-full px-2 py-1 transition-colors hover:bg-[#F6F1EE] disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-gray-700"
      >
        {lang === "zh" ? "上一页" : "Prev"}
      </button>
      <span>
        <AnimatedValue value={`${page}/${totalPages}`} />
      </span>
      <button
        type="button"
        onClick={onNext}
        disabled={page >= totalPages}
        className="rounded-full px-2 py-1 transition-colors hover:bg-[#F6F1EE] disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-gray-700"
      >
        {lang === "zh" ? "下一页" : "Next"}
      </button>
    </div>
  );
}
