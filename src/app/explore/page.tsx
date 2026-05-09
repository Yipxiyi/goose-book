"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { StreamingMarkdownRenderer } from "@/components/reader/StreamingMarkdownRenderer";
import { StoryBookCard } from "@/components/story/StoryBookCard";
import { resolveStoryLanguage } from "@/constants";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import {
  LLMUsageTracker,
  StoryEngine,
  inferTopicTags,
} from "@/lib/services";
import { LAYERS } from "@/constants";

type LayerSelection = "auto" | number;

const INSPIRATION_ZH = [
  "为什么天是蓝的？",
  "电梯是怎么工作的？",
  "咖啡因到底是怎么让人清醒的？",
  "隧道是怎么挖的？",
  "WiFi 信号怎么穿墙？",
  "为什么我们会做梦？",
];

const INSPIRATION_EN = [
  "Why is the sky blue?",
  "How do elevators work?",
  "How does caffeine keep you awake?",
  "How are tunnels built?",
  "How does WiFi pass through walls?",
  "Why do we dream?",
];

export default function ExplorePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

  const { narrativeStylePresets, preferences, t, llmConfig } =
    usePreferencesStore();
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
    setCurrentStory,
    recordVisit,
  } = useStoryStore();

  const { incrementStoriesRead } = usePreferencesStore();

  const [topic, setTopic] = useState(searchParams.get("topic") ?? "");
  const [additionalInstructions, setAdditionalInstructions] = useState("");
  const [manualSourceText, setManualSourceText] = useState("");
  const [importPreview, setImportPreview] = useState<{
    content: string;
    sourceSite: string;
    sourceTitle: string;
    sourceUrl: string;
  } | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [suggestedLayer, setSuggestedLayer] = useState<number | null>(null);
  const [suggestionReason, setSuggestionReason] = useState("");
  const [isAssessing, setIsAssessing] = useState(false);
  const [selectedLayer, setSelectedLayer] = useState<LayerSelection>("auto");
  const [selectedSectionId, setSelectedSectionId] = useState("new-story");
  const [isOffline, setIsOffline] = useState(false);

  const lang = preferences.uiLanguage;
  const inspirations = lang === "zh" ? INSPIRATION_ZH : INSPIRATION_EN;
  const isUrlInput = /^https?:\/\//i.test(topic.trim());
  const recentStories = useMemo(() => stories.slice(0, 8), [stories]);
  const selectedStory = useMemo(
    () => stories.find((story) => story.id === selectedSectionId) ?? null,
    [selectedSectionId, stories]
  );

  // Auto-focus input
  useEffect(() => {
    inputRef.current?.focus();
    void loadStories();
    return () => {
      // Clean up generating state on unmount
      setGenerating(false, "");
    };
  }, [loadStories, preferences.preferredDepth, setGenerating]);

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
      return payload as {
        content: string;
        sourceSite: string;
        sourceTitle: string;
        sourceUrl: string;
      };
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Import failed.");
      return null;
    } finally {
      setIsImporting(false);
    }
  };

  const handleAssessComplexity = async () => {
    if (!topic.trim() || !llmConfig || isOffline) return;

    setIsAssessing(true);
    try {
      const imported = isUrlInput ? await importSource() : importPreview;
      if (isUrlInput && !imported) {
        return;
      }

      const engine = new StoryEngine(llmConfig);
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

    setGenerating(true, "");
    setError(null);

    try {
      const engine = new StoryEngine(llmConfig);
      const preferredLayer =
        selectedLayer === "auto" ? await handleAssessComplexity() : selectedLayer;
      const storyLanguage = resolveStoryLanguage(
        preferences.storyLanguagePreference,
        preferences.uiLanguage
      );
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
      const imported = isUrlInput ? await importSource() : importPreview;
      if (isUrlInput && !imported) {
        return;
      }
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
      setError(
        err instanceof Error ? err.message : "Failed to generate story"
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (suggestedLayer === null) {
        void handleSubmit();
        return;
      }
      void handleSubmit();
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="max-w-3xl text-4xl font-black leading-tight text-[#2F2B28] dark:text-warm-50 md:text-5xl">
          {t("explore.title")}
        </h1>
      </div>

      <div className="grid gap-7 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-2 lg:overflow-visible">
            <button
              type="button"
              onClick={() => setSelectedSectionId("new-story")}
              className={`min-w-max rounded-2xl border px-4 py-3 text-left font-sans text-sm font-semibold transition-colors lg:w-full ${
                selectedSectionId === "new-story"
                  ? "border-goose-300 bg-goose-50 text-goose-800 dark:border-goose-700 dark:bg-goose-900/20 dark:text-goose-200"
                  : "border-gray-200 bg-white text-gray-700 hover:border-goose-200 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              }`}
            >
              {lang === "zh" ? "创建新故事" : "Create New Story"}
            </button>
            {isGenerating && (
              <button
                type="button"
                className="min-w-max rounded-2xl border border-goose-200 bg-white px-4 py-3 text-left font-sans text-sm text-goose-700 dark:border-goose-800/40 dark:bg-gray-800 dark:text-goose-300 lg:w-full"
              >
                {lang === "zh" ? "生成中" : "Generating"}
              </button>
            )}
          </div>

          <div className="hidden text-xs font-sans font-bold uppercase tracking-wider text-[#7D746D] lg:mb-3 lg:block">
            {lang === "zh" ? "最近生成" : "Recent Stories"}
          </div>
          <div className="grid gap-3">
            {recentStories.map((story) => (
              <StoryBookCard
                key={story.id}
                story={story}
                variant="row"
                selected={selectedSectionId === story.id}
                onClick={() => setSelectedSectionId(story.id)}
                meta={`${new Date(story.createdAt).toLocaleDateString(
                  lang === "zh" ? "zh-CN" : "en-US",
                  { month: "short", day: "numeric" }
                )} · ${
                  story.readProgress ? Math.round(story.readProgress * 100) : 0
                }%`}
              />
            ))}
          </div>
        </aside>

        <main className="min-w-0">
          {selectedStory && selectedSectionId !== "new-story" && (
            <section className="mb-6 rounded-[2rem] border border-[#E8DED8] bg-white p-6 shadow-[0_20px_44px_rgba(47,43,40,0.08)] dark:border-gray-700 dark:bg-gray-800">
              <div className="grid gap-5 sm:grid-cols-[7rem_minmax(0,1fr)]">
                <StoryBookCard story={selectedStory} selected compactOnly />
                <div>
                  <div className="mb-2 text-sm font-sans font-semibold text-[#7D746D] dark:text-gray-400">
                    {lang === "zh" ? "故事信息" : "Story info"}
                  </div>
                  <h2 className="text-2xl font-black text-[#2F2B28] dark:text-gray-100">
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
                  <button
                    type="button"
                    onClick={() => router.push(`/reader?id=${selectedStory.id}`)}
                    className="mt-5 rounded-2xl bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] shadow-[0_10px_22px_rgba(232,155,0,0.2)] transition-all hover:-translate-y-0.5 hover:bg-[#E89B00] active:translate-y-0"
                  >
                    {lang === "zh" ? "进入阅读器" : "Open Reader"}
                  </button>
                </div>
              </div>
            </section>
          )}

          {selectedSectionId === "new-story" && (
            <>
      {/* Input */}
      <div className="relative mb-6">
        <input
          ref={inputRef}
          type="text"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            setSuggestedLayer(null);
            setImportPreview(null);
            setImportError("");
          }}
          onKeyDown={handleKeyDown}
          placeholder={t("explore.inputPlaceholder")}
            className="w-full rounded-[1.75rem] border-2 border-[#E8DED8] bg-white px-5 py-4 font-sans text-lg text-[#2F2B28] shadow-[0_14px_34px_rgba(47,43,40,0.06)] transition-colors focus:border-[#FBB929] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          disabled={isGenerating}
        />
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
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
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

      <div className="mb-6">
        <textarea
          value={additionalInstructions}
          onChange={(event) => setAdditionalInstructions(event.target.value)}
          placeholder={
            lang === "zh"
              ? "补充生成要求，比如强调某个角度、语气或输出重点。"
              : "Optional guidance for tone, angle, or what to emphasize."
          }
          className="h-28 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-sans text-gray-800 focus:border-goose-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        />
      </div>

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
      <div className="flex flex-col gap-3 mb-6 sm:flex-row">
        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={!topic.trim() || !llmConfig || isGenerating || isAssessing || isOffline}
          className="flex-1 rounded-2xl bg-[#FBB929] px-6 py-3 font-sans font-black text-[#2F2B28] shadow-[0_12px_24px_rgba(232,155,0,0.24)] transition-all hover:-translate-y-0.5 hover:bg-[#E89B00] disabled:cursor-not-allowed disabled:opacity-50"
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
        <div className="flex items-center gap-2 rounded-2xl border border-[#E8DED8] bg-white px-3 py-2 font-sans text-sm dark:border-gray-700 dark:bg-gray-800">
          <span className="text-gray-500 dark:text-gray-400">
            {lang === "zh" ? "层级" : "Layer"}
          </span>
          <select
            value={selectedLayer}
            onChange={(event) =>
              setSelectedLayer(
                event.target.value === "auto" ? "auto" : Number(event.target.value)
              )
            }
            className="bg-transparent font-semibold text-gray-800 outline-none dark:text-gray-100"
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
          <button
            type="button"
            onClick={() =>
              selectedLayer !== "auto" &&
              usePreferencesStore.getState().setPreferredDepth(selectedLayer)
            }
            disabled={selectedLayer === "auto"}
            className="text-xs text-goose-700 disabled:opacity-40 dark:text-goose-300"
          >
            {lang === "zh" ? "设为默认" : "Default"}
          </button>
        </div>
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

      {/* Inspiration cards */}
      {!isGenerating && (
        <section>
          <h2 className="text-sm font-sans text-gray-500 dark:text-gray-400 mb-3 uppercase tracking-wider">
            {t("explore.inspirationCards")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {inspirations.map((inspiration) => (
              <button
                key={inspiration}
                onClick={() => {
                  setTopic(inspiration);
                  setSuggestedLayer(null);
                }}
                className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 text-left hover:border-goose-300 dark:hover:border-goose-600 hover:shadow-sm transition-all font-sans"
              >
                <span className="text-gray-700 dark:text-gray-200">{inspiration}</span>
              </button>
            ))}
          </div>
        </section>
      )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
