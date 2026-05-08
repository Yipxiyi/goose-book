"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookmarkPanel } from "@/components/reader/BookmarkPanel";
import { ReaderToc } from "@/components/reader/ReaderToc";
import { ReaderToolbar } from "@/components/reader/ReaderToolbar";
import { StreamingMarkdownRenderer } from "@/components/reader/StreamingMarkdownRenderer";
import { StoryCover } from "@/components/story/StoryCover";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import {
  StoryEngine,
  buildStoryExplorationPath,
  createTokenUsageRecord,
  exportExplorationPathToMarkdown,
  getNextPendingGaggleChapter,
  getVFormationBranch,
  getVisibleVFormationBranches,
  setGaggleGenerationMode,
  setVFormationActivePath,
  setVFormationPaused,
} from "@/lib/services";
import { ExportService } from "@/lib/services/exportService";
import { LAYERS, getLayerByLevel, getNarrativeStyleName } from "@/constants";
import type { Story, StoryBookmark, StoryChapter, StoryLayer } from "@/types";
import { getTokenUsageByPeriod, saveTokenUsage } from "@/lib/storage";

const FEEDBACK_KEYS = [
  "upvote",
  "downvote",
  "too-shallow",
  "too-deep",
  "not-interesting",
  "fact-questionable",
  "style-mismatch",
] as const;

function replaceStoryLayer(story: Story, layer: StoryLayer): Story {
  const existingIndex = story.layers.findIndex(
    (candidate) => candidate.level === layer.level
  );
  const layers =
    existingIndex >= 0
      ? story.layers.map((candidate, index) =>
          index === existingIndex ? layer : candidate
        )
      : [...story.layers, layer];

  return {
    ...story,
    layers: layers.sort((left, right) => left.level - right.level),
    currentLayer: layer.level,
  };
}

export default function ReaderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const storyId = searchParams.get("id");
  const contentRef = useRef<HTMLDivElement>(null);

  const { narrativeStylePresets, preferences, setReaderSettings, t, llmConfig } =
    usePreferencesStore();
  const {
    currentStory,
    setCurrentStory,
    stories,
    loadStories,
    toggleFavorite,
    switchLayer,
    addLayerToStory,
    addBookmark,
    removeBookmark,
    updateLayerProgress,
    updateStory,
    recordVisit,
    submitStoryFeedback,
  } = useStoryStore();

  const [loadingLayer, setLoadingLayer] = useState<number | null>(null);
  const [loadingDeepStepId, setLoadingDeepStepId] = useState<string | null>(null);
  const [streamingContent, setStreamingContent] = useState("");
  const [deepModeNotice, setDeepModeNotice] = useState("");
  const [todayTokenTotal, setTodayTokenTotal] = useState(0);
  const [showExport, setShowExport] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [shareState, setShareState] = useState<{
    loading: boolean;
    shareId?: string;
    shareUrl?: string;
    sharedLayer: number;
  }>({
    loading: false,
    sharedLayer: 1,
  });
  const [activeChapterId, setActiveChapterId] = useState<string | undefined>();
  const [bookmarkNote, setBookmarkNote] = useState("");
  const visitedRef = useRef<string | null>(null);
  const progressSaveRef = useRef(0);
  const pauseAfterCurrentStepRef = useRef(false);

  const lang = preferences.uiLanguage;
  const fontSize = preferences.fontSize;
  const activeChaptersForHooks = useMemo(
    () =>
      currentStory?.chapters?.filter(
        (chapter) => chapter.layerLevel === currentStory.currentLayer
      ) ?? [],
    [currentStory?.chapters, currentStory?.currentLayer]
  );

  // Load story
  useEffect(() => {
    if (!storyId) {
      router.push("/");
      return;
    }

    const loadStory = async () => {
      if (stories.length === 0) {
        await loadStories();
      }
    };
    loadStory();
  }, [storyId, stories, loadStories, router]);

  // Set current story from loaded stories
  useEffect(() => {
    if (storyId && stories.length > 0) {
      const story = stories.find((s) => s.id === storyId);
      if (story) {
        setCurrentStory(story);
        // Only record visit once per storyId per mount
        if (visitedRef.current !== storyId) {
          visitedRef.current = storyId;
          recordVisit(story);
        }
      }
    }
  }, [storyId, stories, setCurrentStory, recordVisit]);

  // Clean up current story on unmount
  useEffect(() => {
    return () => {
      setCurrentStory(null);
    };
  }, [setCurrentStory]);

  // Track scroll progress
  useEffect(() => {
    const handleScroll = () => {
      if (!currentStory || !contentRef.current) return;
      const el = contentRef.current;
      const progress = el.scrollTop / (el.scrollHeight - el.clientHeight || 1);
      const now = Date.now();
      if (now - progressSaveRef.current < 700) {
        return;
      }
      progressSaveRef.current = now;
      const activeChapter =
        activeChaptersForHooks.find((chapter) => {
          const target = document.getElementById(chapter.anchor);
          if (!target) {
            return false;
          }
          return target.offsetTop <= el.scrollTop + 120;
        }) ?? activeChaptersForHooks[0];
      setActiveChapterId(activeChapter?.id);
      updateLayerProgress(currentStory.id, {
        layerLevel: currentStory.currentLayer,
        chapterId: activeChapter?.id,
        progress: Math.min(1, progress),
        scrollTop: el.scrollTop,
      });
    };

    const el = contentRef.current;
    el?.addEventListener("scroll", handleScroll);
    return () => el?.removeEventListener("scroll", handleScroll);
  }, [activeChaptersForHooks, currentStory, updateLayerProgress]);

  useEffect(() => {
    if (!currentStory || !contentRef.current) {
      return;
    }

    const saved =
      currentStory.readingProgressByLayer?.[String(currentStory.currentLayer)];
    setActiveChapterId(saved?.chapterId ?? activeChaptersForHooks[0]?.id);
    contentRef.current.scrollTop = saved?.scrollTop ?? 0;
  }, [activeChaptersForHooks, currentStory]);

  useEffect(() => {
    getTokenUsageByPeriod("day")
      .then((entries) =>
        setTodayTokenTotal(
          entries.reduce((total, entry) => total + entry.totalTokens, 0)
        )
      )
      .catch(() => setTodayTokenTotal(0));
  }, [currentStory?.id]);

  const handleSwitchLayer = useCallback(
    async (level: number) => {
      if (!currentStory || !llmConfig) return;

      // Check if layer already exists
      const existingLayer = currentStory.layers.find(
        (l) => l.level === level
      );
      if (existingLayer) {
        switchLayer(currentStory.id, level);
        return;
      }

      // Generate new layer
      setLoadingLayer(level);
      setStreamingContent("");

      try {
        const engine = new StoryEngine(llmConfig);
        const isDeepLayer = level >= 4;
        const { inputTokens, layer, outputTokens } =
          await engine.generateAdditionalLayer(
          currentStory,
          level,
          isDeepLayer
            ? undefined
            : (token) => setStreamingContent((prev) => prev + token),
          {
            deepPreferences: preferences.deepExploration,
            maxTokens: preferences.deepExploration.maxTokensPerRequest,
          }
        );

        await addLayerToStory(currentStory.id, layer);

        await saveTokenUsage(
          createTokenUsageRecord({
            config: llmConfig,
            storyId: currentStory.id,
            layerLevel: level,
            mode: isDeepLayer ? "deep-outline" : "layer",
            inputTokens,
            outputTokens,
            inputText: currentStory.topic,
            outputText: layer.content,
          })
        );
        if (isDeepLayer) {
          setDeepModeNotice(
            lang === "zh"
              ? "深度模式先生成结构，再按需继续展开。"
              : "Deep mode starts with structure first, then continues on demand."
          );
        }
      } catch (err) {
        console.error("Failed to generate layer:", err);
      } finally {
        setLoadingLayer(null);
        setStreamingContent("");
      }
    },
    [currentStory, llmConfig, preferences.deepExploration, lang, switchLayer, addLayerToStory]
  );

  const handleCuriosityLink = useCallback(
    (topic: string) => {
      router.push(
        `/explore?topic=${encodeURIComponent(topic)}&source=curiosity-link&parentStoryId=${currentStory?.id ?? ""}`
      );
    },
    [currentStory?.id, router]
  );

  const handleFeedback = useCallback(
    async (kind: (typeof FEEDBACK_KEYS)[number]) => {
      if (!currentStory) {
        return;
      }

      await submitStoryFeedback(currentStory.id, kind);
      setFeedbackMessage(t("reader.feedbackSaved"));
      window.setTimeout(() => setFeedbackMessage(""), 1800);
    },
    [currentStory, submitStoryFeedback, t]
  );

  const handleExport = useCallback(
    async (format: "epub" | "kindle-epub" | "pdf" | "markdown") => {
      if (!currentStory) return;

      const exportService = new ExportService();
      const config = {
        format,
        includeCuriosityLinks: true,
        includeMetadata: true,
        currentLayerOnly: false,
        printFriendly: format === "pdf",
      };

      try {
        setIsExporting(true);
        if (format === "markdown") {
          const md = await exportService.exportToMarkdown(currentStory, config);
          const blob = new Blob([md], { type: "text/markdown" });
          exportService.downloadFile(blob, `${currentStory.title}.md`);
        } else if (format === "epub" || format === "kindle-epub") {
          const blob = await exportService.exportToEpub(currentStory, config);
          exportService.downloadFile(
            blob,
            `${currentStory.title}${format === "kindle-epub" ? "-kindle" : ""}.epub`
          );
        } else {
          const blob = await exportService.exportToPdf(currentStory, config);
          exportService.downloadFile(blob, `${currentStory.title}.pdf`);
        }
      } catch (err) {
        console.error("Export failed:", err);
      } finally {
        setIsExporting(false);
      }

      setShowExport(false);
    },
    [currentStory]
  );

  const persistDeepLayer = useCallback(
    async (
      story: Story,
      layer: StoryLayer,
      usage?: {
        mode: "deep-outline" | "deep-chapter" | "deep-branch";
        inputTokens: number;
        outputTokens: number;
      }
    ) => {
      await addLayerToStory(story.id, layer);
      if (usage) {
        await saveTokenUsage(
          createTokenUsageRecord({
            config: llmConfig!,
            storyId: story.id,
            layerLevel: layer.level,
            mode: usage.mode,
            inputTokens: usage.inputTokens,
            outputTokens: usage.outputTokens,
            inputText: story.topic,
            outputText: layer.content,
          })
        );
      }

      const nextStory = replaceStoryLayer(story, layer);
      setCurrentStory(nextStory);
      const todayEntries = await getTokenUsageByPeriod("day");
      setTodayTokenTotal(
        todayEntries.reduce((total, entry) => total + entry.totalTokens, 0)
      );
      return nextStory;
    },
    [addLayerToStory, llmConfig, setCurrentStory]
  );

  const handleContinueGaggle = useCallback(
    async (chapterId?: string, autoContinue = false) => {
      if (!currentStory || !llmConfig) {
        return;
      }

      const layer =
        currentStory.layers.find((candidate) => candidate.level === 4) ?? null;
      if (layer?.deepExploration?.mode !== "gaggle") {
        return;
      }

      pauseAfterCurrentStepRef.current = false;
      let workingStory = currentStory;
      let workingLayer = layer;
      let targetChapterId = chapterId;
      setDeepModeNotice("");

      while (true) {
        const deep = workingLayer.deepExploration;
        if (deep?.mode !== "gaggle") {
          break;
        }

        const chapter =
          deep.chapters.find((candidate) => candidate.id === targetChapterId) ??
          getNextPendingGaggleChapter(deep);
        if (!chapter) {
          setDeepModeNotice(
            lang === "zh"
              ? "Gaggle 全部章节都已生成完成。"
              : "All Gaggle chapters have been generated."
          );
          break;
        }

        setLoadingDeepStepId(chapter.id);
        setStreamingContent("");

        try {
          const engine = new StoryEngine(llmConfig);
          const { layer: nextLayer, inputTokens, outputTokens } =
            await engine.generateGaggleChapter(
              workingStory,
              workingLayer,
              chapter,
              preferences.deepExploration.maxTokensPerRequest,
              (token) => setStreamingContent((prev) => prev + token)
            );

          workingStory = await persistDeepLayer(workingStory, nextLayer, {
            mode: "deep-chapter",
            inputTokens,
            outputTokens,
          });
          workingLayer = nextLayer;
        } catch (error) {
          console.error("Failed to continue Gaggle deep dive:", error);
          break;
        } finally {
          setStreamingContent("");
          setLoadingDeepStepId(null);
        }

        targetChapterId = undefined;
        if (!autoContinue || pauseAfterCurrentStepRef.current) {
          break;
        }
      }
    },
    [
      currentStory,
      llmConfig,
      lang,
      persistDeepLayer,
      preferences.deepExploration.maxTokensPerRequest,
    ]
  );

  const handleSetGaggleAutoContinue = useCallback(
    async (autoContinue: boolean) => {
      if (!currentStory) {
        return;
      }

      const layer =
        currentStory.layers.find((candidate) => candidate.level === 4) ?? null;
      if (!layer) {
        return;
      }

      const nextLayer = setGaggleGenerationMode(layer, {
        autoContinue,
        paused: !autoContinue,
      });
      await updateStory(replaceStoryLayer(currentStory, nextLayer));
      setCurrentStory(replaceStoryLayer(currentStory, nextLayer));
    },
    [currentStory, updateStory, setCurrentStory]
  );

  const handlePauseDeepSequence = useCallback(async () => {
    pauseAfterCurrentStepRef.current = true;
    if (!currentStory) {
      return;
    }

    const layer =
      currentStory.layers.find((candidate) => candidate.level === 4) ?? null;
    if (!layer) {
      return;
    }

    const nextLayer = setGaggleGenerationMode(layer, { paused: true });
    await updateStory(replaceStoryLayer(currentStory, nextLayer));
    setCurrentStory(replaceStoryLayer(currentStory, nextLayer));
    setDeepModeNotice(
      lang === "zh"
        ? "会在当前章节结束后暂停自动续写。"
        : "Auto-continue will pause after the current chapter."
    );
  }, [currentStory, updateStory, setCurrentStory, lang]);

  const handleOpenVFormationBranch = useCallback(
    async (branchId: string) => {
      if (!currentStory || !llmConfig) {
        return;
      }

      const layer =
        currentStory.layers.find((candidate) => candidate.level === 5) ?? null;
      if (!layer) {
        return;
      }

      const branch = getVFormationBranch(layer, branchId);
      if (!branch) {
        return;
      }

      if (branch.content) {
        const nextLayer = setVFormationActivePath(
          setVFormationPaused(layer, false),
          branch.id
        );
        await updateStory(replaceStoryLayer(currentStory, nextLayer));
        setCurrentStory(replaceStoryLayer(currentStory, nextLayer));
        return;
      }

      setLoadingDeepStepId(branch.id);
      setStreamingContent("");
      setDeepModeNotice("");

      try {
        const engine = new StoryEngine(llmConfig);
        const { layer: nextLayer, inputTokens, outputTokens } =
          await engine.generateVFormationBranch(
            currentStory,
            layer,
            branch.id,
            preferences.deepExploration.maxTokensPerRequest,
            (token) => setStreamingContent((prev) => prev + token)
          );

        await persistDeepLayer(currentStory, nextLayer, {
          mode: "deep-branch",
          inputTokens,
          outputTokens,
        });
      } catch (error) {
        console.error("Failed to open V-Formation branch:", error);
      } finally {
        setStreamingContent("");
        setLoadingDeepStepId(null);
      }
    },
    [
      currentStory,
      llmConfig,
      persistDeepLayer,
      preferences.deepExploration.maxTokensPerRequest,
      updateStory,
      setCurrentStory,
    ]
  );

  const handleNavigateVFormationPath = useCallback(
    async (branchId?: string) => {
      if (!currentStory) {
        return;
      }

      const layer =
        currentStory.layers.find((candidate) => candidate.level === 5) ?? null;
      if (!layer) {
        return;
      }

      const nextLayer = setVFormationActivePath(layer, branchId);
      await updateStory(replaceStoryLayer(currentStory, nextLayer));
      setCurrentStory(replaceStoryLayer(currentStory, nextLayer));
    },
    [currentStory, updateStory, setCurrentStory]
  );

  const handleCreateShare = useCallback(async () => {
    if (!currentStory) {
      return;
    }

    setShareState((current) => ({ ...current, loading: true }));
    try {
      const response = await fetch("/api/shares", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          story: currentStory,
          sharedLayer: shareState.sharedLayer,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Share failed.");
      }

      setShareState((current) => ({
        ...current,
        loading: false,
        shareId: payload.id,
        shareUrl: payload.shareUrl,
      }));
    } catch (error) {
      console.error("Share failed:", error);
      setShareState((current) => ({ ...current, loading: false }));
    }
  }, [currentStory, shareState.sharedLayer]);

  const handleRevokeShare = useCallback(async () => {
    if (!shareState.shareId) {
      return;
    }

    setShareState((current) => ({ ...current, loading: true }));
    await fetch(`/api/shares/${shareState.shareId}`, {
      method: "DELETE",
    });
    setShareState({
      loading: false,
      shareId: undefined,
      shareUrl: undefined,
      sharedLayer: shareState.sharedLayer,
    });
  }, [shareState.shareId, shareState.sharedLayer]);

  const handleSelectChapter = useCallback((chapter: StoryChapter) => {
    setActiveChapterId(chapter.id);
    const target = document.getElementById(chapter.anchor);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleAddBookmark = useCallback(async () => {
    if (!currentStory) {
      return;
    }

    const chapter =
      activeChaptersForHooks.find((item) => item.id === activeChapterId) ??
      activeChaptersForHooks[0];
    await addBookmark(currentStory.id, {
      chapterId: chapter?.id,
      layerLevel: currentStory.currentLayer,
      anchor: chapter?.anchor,
      note: bookmarkNote.trim() || undefined,
    });
    setBookmarkNote("");
  }, [
    activeChapterId,
    activeChaptersForHooks,
    addBookmark,
    bookmarkNote,
    currentStory,
  ]);

  const handleSelectBookmark = useCallback(
    (bookmark: StoryBookmark) => {
      const chapter = activeChaptersForHooks.find(
        (item) => item.id === bookmark.chapterId
      );
      if (chapter) {
        handleSelectChapter(chapter);
      }
    },
    [activeChaptersForHooks, handleSelectChapter]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!currentStory) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;

      switch (e.key) {
        case "1":
        case "2":
        case "3":
        case "4":
        case "5":
          handleSwitchLayer(parseInt(e.key));
          break;
        case "ArrowLeft": {
          const prev = Math.max(1, currentStory.currentLayer - 1);
          handleSwitchLayer(prev);
          break;
        }
        case "ArrowRight": {
          const next = Math.min(5, currentStory.currentLayer + 1);
          handleSwitchLayer(next);
          break;
        }
        case "s":
        case "S":
          toggleFavorite(currentStory.id);
          break;
        case "e":
        case "E":
          setShowExport((prev) => !prev);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentStory, handleSwitchLayer, toggleFavorite]);

  if (!currentStory) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4">🪿</div>
          <div className="text-gray-500 dark:text-gray-400 font-sans">{t("reader.loading")}</div>
        </div>
      </div>
    );
  }

  const activeLayer =
    currentStory.layers.find((l) => l.level === currentStory.currentLayer) ??
    currentStory.layers[0];
  const explorationPath = buildStoryExplorationPath(currentStory.id, stories);
  const activeDeepExploration = activeLayer?.deepExploration;
  const projectedDeepTotal = activeDeepExploration?.estimate
    ? todayTokenTotal + activeDeepExploration.estimate.projectedTotalTokens
    : 0;
  const shouldWarnDailyBudget =
    Boolean(activeDeepExploration?.estimate) &&
    projectedDeepTotal >
      (activeDeepExploration?.estimate.dailyWarningThreshold ?? Number.MAX_SAFE_INTEGER);
  const visibleVFormationBranches =
    activeDeepExploration?.mode === "v-formation"
      ? getVisibleVFormationBranches(activeDeepExploration)
      : [];
  const activeChapters = currentStory.chapters?.filter(
    (chapter) => chapter.layerLevel === currentStory.currentLayer
  ) ?? [];
  const isStreaming = (loadingLayer !== null || loadingDeepStepId !== null) && Boolean(streamingContent);
  const displayedMarkdown = isStreaming ? streamingContent : activeLayer?.content ?? "";
  const readerFontFamily =
    preferences.readerSettings.font === "system-sans"
      ? "Inter, ui-sans-serif, system-ui, sans-serif"
      : preferences.readerSettings.font === "noto-serif-sc"
      ? '"Noto Serif SC", ui-serif, Georgia, serif'
      : preferences.readerSettings.font === "lxgw-wenkai"
      ? '"LXGW WenKai", "PingFang SC", serif'
      : preferences.readerSettings.font === "custom" &&
        preferences.readerSettings.customFontFamily?.trim()
      ? preferences.readerSettings.customFontFamily
      : 'Georgia, "Times New Roman", "Songti SC", serif';

  return (
    <div className="max-w-3xl lg:max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => router.back()}
          className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 font-sans text-sm"
        >
          ← {t("reader.back")}
        </button>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-full border border-gray-200 px-3 py-1 text-xs font-sans text-gray-500 dark:border-gray-700 dark:text-gray-300">
            <label>{t("reader.share")}</label>
            <select
              value={shareState.sharedLayer}
              onChange={(event) =>
                setShareState((current) => ({
                  ...current,
                  sharedLayer: Number(event.target.value),
                }))
              }
              className="bg-transparent text-gray-700 dark:text-gray-200"
            >
              {currentStory.layers.map((layer) => (
                <option key={layer.id} value={layer.level}>
                  {layer.codeName}
                </option>
              ))}
            </select>
            {!shareState.shareId ? (
              <button
                type="button"
                onClick={handleCreateShare}
                className="text-goose-600"
              >
                {shareState.loading ? "..." : t("general.confirm")}
              </button>
            ) : (
              <button type="button" onClick={handleRevokeShare} className="text-red-500">
                {shareState.loading ? "..." : t("general.delete")}
              </button>
            )}
          </div>
          <button
            onClick={() => toggleFavorite(currentStory.id)}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title={
              currentStory.isFavorited
                ? t("reader.unfavorite")
                : t("reader.favorite")
            }
          >
            {currentStory.isFavorited ? "❤️" : "🤍"}
          </button>
          <div className="relative">
            <button
              onClick={() => setShowExport(!showExport)}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title={t("reader.export")}
            >
              📤
            </button>
            {showExport && (
              <div className="absolute right-0 top-full mt-2 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-10 min-w-[180px]">
                <button
                  onClick={() => handleExport("epub")}
                  className="w-full px-4 py-2 text-left text-sm font-sans hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  {isExporting ? t("export.downloading") : t("export.epub")}
                </button>
                <button
                  onClick={() => handleExport("pdf")}
                  className="w-full px-4 py-2 text-left text-sm font-sans hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  {isExporting ? t("export.downloading") : t("export.pdf")}
                </button>
                <button
                  onClick={() => handleExport("kindle-epub")}
                  className="w-full px-4 py-2 text-left text-sm font-sans hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  {isExporting ? t("export.downloading") : t("export.kindleEpub")}
                </button>
                <button
                  onClick={() => handleExport("markdown")}
                  className="w-full px-4 py-2 text-left text-sm font-sans hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  {isExporting ? t("export.downloading") : t("export.markdown")}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Title */}
      <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-2">
        {currentStory.title}
      </h1>
      <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400 font-sans mb-6">
        <span>
          {getNarrativeStyleName(
            currentStory.narrativeStyle,
            lang,
            narrativeStylePresets,
            currentStory.narrativeStyleName
          )}
        </span>
        {currentStory.tokenUsage && (
          <>
            <span>·</span>
            <span>
              {currentStory.tokenUsage.totalTokens.toLocaleString()} tokens
            </span>
          </>
        )}
      </div>

      <section className="mb-6 grid gap-5 rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <StoryCover story={currentStory} compact />
        <div className="space-y-4">
          <ReaderToolbar
            settings={preferences.readerSettings}
            onChange={setReaderSettings}
            onAddBookmark={() => void handleAddBookmark()}
          />
          <input
            value={bookmarkNote}
            onChange={(event) => setBookmarkNote(event.target.value)}
            placeholder={lang === "zh" ? "书签备注（可选）" : "Bookmark note (optional)"}
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 font-sans text-sm dark:border-gray-700 dark:bg-gray-900"
          />
          <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
            <div
              className="h-full bg-goose-500"
              style={{
                width: `${Math.round(
                  (currentStory.readingProgressByLayer?.[
                    String(currentStory.currentLayer)
                  ]?.progress ?? currentStory.readProgress) * 100
                )}%`,
              }}
            />
          </div>
        </div>
      </section>

      <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
        <div className="mb-3 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
          {t("reader.feedback")}
        </div>
        <div className="flex flex-wrap gap-2">
          <FeedbackButton
            label={t("reader.feedbackUpvote")}
            onClick={() => void handleFeedback("upvote")}
          />
          <FeedbackButton
            label={t("reader.feedbackDownvote")}
            onClick={() => void handleFeedback("downvote")}
          />
          <FeedbackButton
            label={t("reader.feedbackTooShallow")}
            onClick={() => void handleFeedback("too-shallow")}
          />
          <FeedbackButton
            label={t("reader.feedbackTooDeep")}
            onClick={() => void handleFeedback("too-deep")}
          />
          <FeedbackButton
            label={t("reader.feedbackNotInteresting")}
            onClick={() => void handleFeedback("not-interesting")}
          />
          <FeedbackButton
            label={t("reader.feedbackFactQuestionable")}
            onClick={() => void handleFeedback("fact-questionable")}
          />
          <FeedbackButton
            label={t("reader.feedbackStyleMismatch")}
            onClick={() => void handleFeedback("style-mismatch")}
          />
        </div>
        {feedbackMessage && (
          <div className="mt-3 text-sm font-sans text-goose-700 dark:text-goose-300">
            {feedbackMessage}
          </div>
        )}
      </section>

      {/* Layer tabs */}
      <div className="mb-6 overflow-x-auto scrollbar-hide">
        <div className="flex gap-2 pb-2">
          {LAYERS.map((layer) => {
            const hasLayer = currentStory.layers.some(
              (l) => l.level === layer.level
            );
            const isActive = currentStory.currentLayer === layer.level;
            const isLoading = loadingLayer === layer.level;

            return (
              <button
                key={layer.level}
                onClick={() => handleSwitchLayer(layer.level)}
                disabled={isLoading}
                className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-sans transition-all ${
                  isActive
                    ? "bg-goose-500 text-white shadow-sm"
                    : hasLayer
                    ? "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-goose-300 dark:hover:border-goose-600"
                    : "bg-gray-50 dark:bg-gray-800/50 text-gray-400 dark:text-gray-500 border border-gray-100 dark:border-gray-700 hover:text-gray-600 dark:hover:text-gray-300"
                } ${isLoading ? "opacity-70" : ""}`}
              >
                {isLoading ? (
                  <span className="animate-pulse">{layer.code}...</span>
                ) : (
                  <>
                    <span title={layer.description[lang]}>
                      {layer.code}
                    </span>
                    <span className="ml-1 text-xs opacity-75" title={layer.description[lang]}>
                      {layer.readTimeLabel[lang]}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-6 text-sm font-sans text-gray-500 dark:text-gray-400">
        {getLayerByLevel(currentStory.currentLayer).displayName[lang]} ·{" "}
        {getLayerByLevel(currentStory.currentLayer).description[lang]}
      </div>

      {shareState.shareUrl && (
        <div className="mb-6 rounded-xl border border-goose-200 bg-goose-50 p-4 text-sm font-sans text-gray-700 dark:border-goose-800/30 dark:bg-goose-900/20 dark:text-gray-200">
          <div className="font-semibold">
            {lang === "zh" ? "分享链接已创建" : "Share link created"}
          </div>
          <div className="mt-2 break-all">
            {typeof window === "undefined"
              ? shareState.shareUrl
              : `${window.location.origin}${shareState.shareUrl}`}
          </div>
        </div>
      )}

      {/* Suggested layer */}
      {currentStory.suggestedLayer &&
        currentStory.suggestedLayer !== currentStory.currentLayer && (
          <div className="mb-6 p-3 bg-goose-50 dark:bg-goose-900/20 rounded-xl border border-goose-200 dark:border-goose-800/30 flex items-center justify-between">
            <div className="text-sm font-sans">
              💡 {t("reader.recommended")}：
              <span className="font-bold">
                {getLayerByLevel(currentStory.suggestedLayer).code}
              </span>
              <span className="text-gray-500 dark:text-gray-400 ml-1">
                (
                {getLayerByLevel(currentStory.suggestedLayer).readTimeLabel[lang]}
                )
              </span>
            </div>
            <button
              onClick={() => handleSwitchLayer(currentStory.suggestedLayer)}
              className="text-sm font-sans text-goose-600 hover:text-goose-700"
            >
              {t("reader.useRecommend")}
            </button>
          </div>
        )}

      {/* Egg layer summary */}
      {currentStory.currentLayer > 1 &&
        currentStory.layers.find((l) => l.level === 1) && (
          <div className="mb-6 p-4 bg-warm-100 dark:bg-gray-800 rounded-xl">
            <div className="text-xs font-sans text-gray-500 dark:text-gray-400 mb-1">Egg</div>
            <div className="text-sm text-gray-700 dark:text-gray-300">
              {currentStory.layers.find((l) => l.level === 1)?.content}
            </div>
          </div>
        )}

      {activeDeepExploration?.mode === "gaggle" && (
        <section className="mb-8 rounded-2xl border border-goose-200 bg-goose-50/80 p-5 dark:border-goose-800/30 dark:bg-goose-900/10">
          <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="text-sm font-sans font-semibold text-goose-700 dark:text-goose-300">
                {lang === "zh" ? "Gaggle 深潜模式" : "Gaggle Deep Dive"}
              </div>
              <h2 className="mt-1 text-xl font-bold text-gray-800 dark:text-gray-100">
                {activeDeepExploration.outlineTitle}
              </h2>
              <p className="mt-2 text-sm font-sans text-gray-600 dark:text-gray-300">
                {activeDeepExploration.outlineSummary}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-sans">
              <span className="rounded-full border border-goose-200 px-3 py-1 text-goose-700 dark:border-goose-700 dark:text-goose-300">
                {lang === "zh" ? "大纲约" : "Outline ~"}{" "}
                {activeDeepExploration.estimate.outlineTokens}
              </span>
              <span className="rounded-full border border-goose-200 px-3 py-1 text-goose-700 dark:border-goose-700 dark:text-goose-300">
                {lang === "zh" ? "单章上限" : "Chapter cap"}{" "}
                {activeDeepExploration.estimate.nextStepTokens}
              </span>
              <span className="rounded-full border border-goose-200 px-3 py-1 text-goose-700 dark:border-goose-700 dark:text-goose-300">
                {lang === "zh" ? "预计总量" : "Projected"}{" "}
                {activeDeepExploration.estimate.projectedTotalTokens}
              </span>
            </div>
          </div>

          {shouldWarnDailyBudget && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-sans text-amber-700 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">
              {lang === "zh"
                ? `按当前节奏，今天的深度探索可能会超过 ${activeDeepExploration.estimate.dailyWarningThreshold.toLocaleString()} tokens。`
                : `At the current pace, today's deep exploration may go beyond ${activeDeepExploration.estimate.dailyWarningThreshold.toLocaleString()} tokens.`}
            </div>
          )}

          {deepModeNotice && (
            <div className="mb-4 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-sans text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
              {deepModeNotice}
            </div>
          )}

          <div className="mb-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                void handleContinueGaggle(
                  undefined,
                  activeDeepExploration.autoContinue
                )
              }
              disabled={Boolean(loadingDeepStepId)}
              className="rounded-full bg-goose-500 px-4 py-2 text-sm font-sans text-white transition-colors hover:bg-goose-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loadingDeepStepId
                ? lang === "zh"
                  ? "正在继续..."
                  : "Continuing..."
                : lang === "zh"
                ? "继续下一章"
                : "Continue next chapter"}
            </button>
            <button
              type="button"
              onClick={() =>
                void handleSetGaggleAutoContinue(
                  !activeDeepExploration.autoContinue
                )
              }
              className="rounded-full border border-gray-200 px-4 py-2 text-sm font-sans text-gray-700 transition-colors hover:bg-white dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              {activeDeepExploration.autoContinue
                ? lang === "zh"
                  ? "改为手动逐章"
                  : "Switch to manual"
                : lang === "zh"
                ? "开启自动续写"
                : "Enable auto-continue"}
            </button>
            {activeDeepExploration.autoContinue && Boolean(loadingDeepStepId) && (
              <button
                type="button"
                onClick={() => void handlePauseDeepSequence()}
                className="rounded-full border border-amber-200 px-4 py-2 text-sm font-sans text-amber-700 transition-colors hover:bg-amber-50 dark:border-amber-800/30 dark:text-amber-300 dark:hover:bg-amber-900/20"
              >
                {lang === "zh" ? "当前章结束后暂停" : "Pause after current chapter"}
              </button>
            )}
          </div>

          <div className="grid gap-3">
            {activeDeepExploration.chapters.map((chapter) => (
              <article
                key={chapter.id}
                className="rounded-xl border border-white/70 bg-white/90 p-4 dark:border-gray-700 dark:bg-gray-800/80"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="text-xs font-sans text-gray-500 dark:text-gray-400">
                      {lang === "zh" ? `第 ${chapter.order} 章` : `Chapter ${chapter.order}`}
                    </div>
                    <div className="mt-1 font-semibold text-gray-800 dark:text-gray-100">
                      {chapter.title}
                    </div>
                    <div className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                      {chapter.content?.slice(0, 140) || chapter.goal}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 text-sm font-sans">
                    <span
                      className={`rounded-full px-3 py-1 ${
                        chapter.status === "complete"
                          ? "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300"
                          : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-200"
                      }`}
                    >
                      {chapter.status === "complete"
                        ? lang === "zh"
                          ? "已完成"
                          : "Done"
                        : lang === "zh"
                        ? "仅大纲"
                        : "Outline only"}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleContinueGaggle(chapter.id, false)
                      }
                      disabled={Boolean(loadingDeepStepId)}
                      className="rounded-full border border-goose-200 px-3 py-1 text-goose-700 transition-colors hover:bg-goose-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-goose-700 dark:text-goose-300 dark:hover:bg-goose-900/20"
                    >
                      {chapter.status === "complete"
                        ? lang === "zh"
                          ? "重生成本章"
                          : "Regenerate"
                        : lang === "zh"
                        ? "生成本章"
                        : "Generate"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeDeepExploration?.mode === "v-formation" && (
        <section className="mb-8 rounded-2xl border border-goose-200 bg-goose-50/80 p-5 dark:border-goose-800/30 dark:bg-goose-900/10">
          <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="text-sm font-sans font-semibold text-goose-700 dark:text-goose-300">
                {lang === "zh" ? "V-Formation 兔子洞" : "V-Formation Rabbit Hole"}
              </div>
              <h2 className="mt-1 text-xl font-bold text-gray-800 dark:text-gray-100">
                {activeDeepExploration.mapTitle}
              </h2>
              <p className="mt-2 text-sm font-sans text-gray-600 dark:text-gray-300">
                {activeDeepExploration.mapSummary}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-sans">
              <span className="rounded-full border border-goose-200 px-3 py-1 text-goose-700 dark:border-goose-700 dark:text-goose-300">
                {lang === "zh" ? "地图约" : "Map ~"}{" "}
                {activeDeepExploration.estimate.outlineTokens}
              </span>
              <span className="rounded-full border border-goose-200 px-3 py-1 text-goose-700 dark:border-goose-700 dark:text-goose-300">
                {lang === "zh" ? "单支上限" : "Branch cap"}{" "}
                {activeDeepExploration.estimate.nextStepTokens}
              </span>
              <span className="rounded-full border border-goose-200 px-3 py-1 text-goose-700 dark:border-goose-700 dark:text-goose-300">
                {lang === "zh" ? "今日累计" : "Today"} {todayTokenTotal.toLocaleString()}
              </span>
            </div>
          </div>

          {shouldWarnDailyBudget && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-sans text-amber-700 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">
              {lang === "zh"
                ? `继续分支探索后，今日总消耗可能超过 ${activeDeepExploration.estimate.dailyWarningThreshold.toLocaleString()} tokens。`
                : `Continuing the branch exploration may push today's total beyond ${activeDeepExploration.estimate.dailyWarningThreshold.toLocaleString()} tokens.`}
            </div>
          )}

          {deepModeNotice && (
            <div className="mb-4 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-sans text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
              {deepModeNotice}
            </div>
          )}

          {activeDeepExploration.activePath.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-sm font-sans text-gray-600 dark:text-gray-300">
              <button
                type="button"
                onClick={() => void handleNavigateVFormationPath()}
                className="rounded-full border border-gray-200 px-3 py-1 text-gray-600 transition-colors hover:bg-white dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                {lang === "zh" ? "回到地图" : "Back to map"}
              </button>
              {activeDeepExploration.activePath.map((branchId) => {
                const branch = getVFormationBranch(activeLayer, branchId);
                if (!branch) {
                  return null;
                }
                return (
                  <button
                    type="button"
                    key={branch.id}
                    onClick={() => void handleNavigateVFormationPath(branch.id)}
                    className="rounded-full bg-white px-3 py-1 text-goose-700 dark:bg-gray-800 dark:text-goose-300"
                  >
                    {branch.title}
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            {visibleVFormationBranches.map((branch) => (
              <article
                key={branch.id}
                className="rounded-xl border border-white/70 bg-white/90 p-4 dark:border-gray-700 dark:bg-gray-800/80"
              >
                <div className="text-xs font-sans text-gray-500 dark:text-gray-400">
                  {branch.depth === 1
                    ? lang === "zh"
                      ? "一级分支"
                      : "Top-level branch"
                    : lang === "zh"
                    ? `第 ${branch.depth} 层分支`
                    : `Depth ${branch.depth}`}
                </div>
                <div className="mt-1 font-semibold text-gray-800 dark:text-gray-100">
                  {branch.title}
                </div>
                <div className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  {branch.question}
                </div>
                <div className="mt-2 text-xs font-sans text-gray-500 dark:text-gray-400">
                  {branch.whyItMatters}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleOpenVFormationBranch(branch.id)}
                    disabled={Boolean(loadingDeepStepId)}
                    className="rounded-full bg-goose-500 px-4 py-2 text-sm font-sans text-white transition-colors hover:bg-goose-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {branch.content
                      ? lang === "zh"
                        ? "重新打开该分支"
                        : "Reopen branch"
                      : loadingDeepStepId === branch.id
                      ? lang === "zh"
                        ? "正在生成..."
                        : "Generating..."
                      : lang === "zh"
                      ? "进入这一支"
                      : "Enter branch"}
                  </button>
                  {branch.status === "complete" && (
                    <span className="rounded-full bg-green-50 px-3 py-2 text-sm font-sans text-green-700 dark:bg-green-900/20 dark:text-green-300">
                      {lang === "zh" ? "已展开" : "Expanded"}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="mb-8 grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)_14rem]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="mb-3 font-sans text-xs uppercase tracking-wider text-gray-400">
            {lang === "zh" ? "目录" : "Contents"}
          </div>
          <ReaderToc
            chapters={activeChapters}
            activeChapterId={activeChapterId}
            onSelect={handleSelectChapter}
          />
        </aside>

        <div
          ref={contentRef}
          className="max-h-[72vh] overflow-y-auto rounded-3xl border border-gray-100 bg-white px-5 py-6 dark:border-gray-800 dark:bg-gray-900 sm:px-8"
        >
          <div
            className="story-content"
            style={{
              fontSize: `${fontSize}px`,
              fontFamily: readerFontFamily,
              lineHeight: preferences.readerSettings.lineHeight,
              letterSpacing: preferences.readerSettings.letterSpacing,
            }}
          >
            {isStreaming || activeChapters.length === 0 ? (
              <StreamingMarkdownRenderer
                markdown={displayedMarkdown}
                streaming={isStreaming}
              />
            ) : (
              activeChapters.map((chapter) => (
                <section key={chapter.id} id={chapter.anchor} className="scroll-mt-6">
                  <StreamingMarkdownRenderer markdown={chapter.content ?? ""} />
                </section>
              ))
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="mb-3 font-sans text-xs uppercase tracking-wider text-gray-400">
            {lang === "zh" ? "书签" : "Bookmarks"}
          </div>
          <BookmarkPanel
            bookmarks={(currentStory.bookmarks ?? []).filter(
              (bookmark) => bookmark.layerLevel === currentStory.currentLayer
            )}
            chapters={activeChapters}
            onDelete={(bookmarkId) =>
              void removeBookmark(currentStory.id, bookmarkId)
            }
            onSelect={handleSelectBookmark}
          />
        </aside>
      </div>

      {explorationPath.length > 1 && (
        <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <div className="mb-3 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
            {lang === "zh" ? "当前故事路径" : "Current Story Path"}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {explorationPath.map((step, index) => (
              <div key={step.storyId} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => router.push(`/reader?id=${step.storyId}`)}
                  className="rounded-full bg-goose-50 px-3 py-1 text-sm font-sans text-goose-700 dark:bg-goose-900/20 dark:text-goose-300"
                >
                  {step.topic}
                </button>
                {index < explorationPath.length - 1 && (
                  <span className="text-gray-400 dark:text-gray-500">→</span>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                downloadMarkdown(
                  `${currentStory.title}-path.md`,
                  exportExplorationPathToMarkdown(
                    lang === "zh" ? "当前故事路径" : "Current Story Path",
                    explorationPath
                  )
                )
              }
              className="rounded-full border border-gray-200 px-3 py-1.5 text-sm font-sans text-gray-600 dark:border-gray-600 dark:text-gray-200"
            >
              {lang === "zh" ? "导出路径 Markdown" : "Export Path Markdown"}
            </button>
            <button
              type="button"
              onClick={() =>
                router.push(
                  `/journey?view=current-story&storyId=${currentStory.id}`
                )
              }
              className="rounded-full border border-goose-200 px-3 py-1.5 text-sm font-sans text-goose-700 dark:border-goose-700 dark:text-goose-300"
            >
              {lang === "zh" ? "查看关联图谱" : "Open Related Graph"}
            </button>
          </div>
        </section>
      )}

      {/* Curiosity links */}
      {currentStory.curiosityLinks.length > 0 && (
        <section className="mt-8 pt-8 border-t border-gray-200">
          <h2 className="text-lg font-bold text-gray-700 dark:text-gray-200 mb-4 font-sans">
            {t("reader.curiosityLinks")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentStory.curiosityLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => handleCuriosityLink(link.toTopic)}
                className="curiosity-card p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 text-left hover:border-goose-300 dark:hover:border-goose-600"
              >
                <div className="font-bold text-gray-800 dark:text-gray-100 mb-1">
                  {link.toTopic}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">{link.linkText}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {(currentStory.sourceUrl || currentStory.sourceTitle || currentStory.sourceSite) && (
        <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <h2 className="mb-3 text-lg font-bold text-gray-700 dark:text-gray-200 font-sans">
            {lang === "zh" ? "来源与说明" : "Source & Notes"}
          </h2>
          <div className="text-sm text-gray-600 dark:text-gray-300">
            {currentStory.sourceUrl ? (
              <a
                href={currentStory.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-goose-700 underline"
              >
                {currentStory.sourceTitle ??
                  currentStory.sourceSite ??
                  currentStory.sourceUrl}
              </a>
            ) : (
              <span>{currentStory.sourceTitle ?? currentStory.sourceSite}</span>
            )}
          </div>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-gray-500 dark:text-gray-400">
            <li>
              {lang === "zh"
                ? "来源事实：来自原始网页内容与标题信息。"
                : "Source facts come from the original page content and title."}
            </li>
            <li>
              {lang === "zh"
                ? "模型推测：为帮助理解而补充的解释、结构整理或合理归纳。"
                : "Model inference includes explanatory framing, structure, and reasonable synthesis."}
            </li>
            <li>
              {lang === "zh"
                ? "故事化表达：为增强可读性加入的叙事组织，仍建议继续核验关键事实。"
                : "Narrative framing is added for readability, so important facts may still need verification."}
            </li>
          </ul>
        </section>
      )}

      {/* Bottom toolbar */}
      <div className="mt-8 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-sm text-gray-400 dark:text-gray-500 font-sans">
        <div className="flex items-center gap-4">
          {/* Font size */}
          <div className="flex items-center gap-1">
            <button
              onClick={() =>
                usePreferencesStore.getState().setFontSize(Math.max(12, fontSize - 1))
              }
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              A-
            </button>
            <span className="text-xs">{fontSize}</span>
            <button
              onClick={() =>
                usePreferencesStore.getState().setFontSize(Math.min(24, fontSize + 1))
              }
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              A+
            </button>
          </div>
        </div>
        <div className="text-xs">
          {currentStory.layers.length} / 5 {lang === "zh" ? "层" : "layers"}
        </div>
      </div>
    </div>
  );
}

function downloadMarkdown(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function FeedbackButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-gray-200 px-3 py-1.5 text-sm font-sans text-gray-600 transition-colors hover:border-goose-300 hover:bg-goose-50 hover:text-goose-700 dark:border-gray-600 dark:text-gray-200 dark:hover:border-goose-600 dark:hover:bg-goose-900/20 dark:hover:text-goose-300"
    >
      {label}
    </button>
  );
}
