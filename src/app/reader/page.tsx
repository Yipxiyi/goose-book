"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookmarkSimple,
  CaretLeft,
  CaretRight,
  DotsThree,
  DownloadSimple,
  GearSix,
  Heart,
  Info,
  List,
  PencilSimpleLine,
  ShareNetwork,
  X,
} from "@phosphor-icons/react";
import { BookmarkPanel } from "@/components/reader/BookmarkPanel";
import { GooseMessage } from "@/components/goose/GooseMessage";
import { PublishDialog } from "@/components/publishing/PublishDialog";
import { ReaderToc } from "@/components/reader/ReaderToc";
import { ReaderToolbar } from "@/components/reader/ReaderToolbar";
import { StreamingMarkdownRenderer } from "@/components/reader/StreamingMarkdownRenderer";
import { AnimatedValue } from "@/components/shared/AnimatedValue";
import { BottomSheet } from "@/components/shared/BottomSheet";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import {
  LLMUsageTracker,
  StoryEngine,
  TOKEN_USAGE_UPDATED_EVENT,
  buildRabbitHoleRecommendations,
  generateStoryShelves,
  getNextPendingGaggleChapter,
  getVFormationBranch,
  getVisibleVFormationBranches,
  setGaggleGenerationMode,
  setVFormationActivePath,
  setVFormationPaused,
} from "@/lib/services";
import { ExportService } from "@/lib/services/exportService";
import { getNarrativeStyleName } from "@/constants";
import type { Story, StoryBookmark, StoryChapter, StoryLayer } from "@/types";
import { getTokenUsageByPeriod } from "@/lib/storage";

const READER_PAGE_CHAR_LIMIT = 2800;
const READER_SERIF_FONT_STACK = [
  "Noto Serif",
  "Noto Serif CJK SC",
  "Noto Serif CJK TC",
  "Noto Serif CJK JP",
  "Noto Serif CJK KR",
  "ui-serif",
  "serif",
]
  .map((font) => (font.includes(" ") ? `"${font}"` : font))
  .join(", ");
const READER_SANS_FONT_STACK = [
  "Noto Sans",
  "Noto Sans CJK SC",
  "Noto Sans CJK TC",
  "Noto Sans CJK JP",
  "Noto Sans CJK KR",
  "ui-sans-serif",
  "system-ui",
  "sans-serif",
]
  .map((font) => (font.includes(" ") ? `"${font}"` : font))
  .join(", ");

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

interface ReaderPageChunk {
  id: string;
  chapterId?: string;
  chapterTitle?: string;
  content: string;
  pageNumberInChapter: number;
}

function splitMarkdownIntoPages(
  markdown: string,
  pageCharLimit = READER_PAGE_CHAR_LIMIT
): string[] {
  const blocks = markdown
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  const pages: string[] = [];
  let current = "";

  for (const block of blocks.length > 0 ? blocks : [markdown.trim()]) {
    const candidate = current ? `${current}\n\n${block}` : block;
    if (candidate.length <= pageCharLimit) {
      current = candidate;
      continue;
    }

    if (current) {
      pages.push(current);
    }

    if (block.length <= pageCharLimit) {
      current = block;
      continue;
    }

    const sentences = block.match(/[^.!?。！？]+[.!?。！？]?/g) ?? [block];
    let sentencePage = "";
    for (const sentence of sentences) {
      const sentenceCandidate = sentencePage
        ? `${sentencePage}${sentence}`
        : sentence;
      if (sentenceCandidate.length <= pageCharLimit) {
        sentencePage = sentenceCandidate;
        continue;
      }
      if (sentencePage.trim()) {
        pages.push(sentencePage.trim());
      }
      sentencePage = sentence;
    }

    if (sentencePage.length <= pageCharLimit) {
      current = sentencePage.trim();
      continue;
    }

    for (let index = 0; index < sentencePage.length; index += pageCharLimit) {
      const slice = sentencePage.slice(index, index + pageCharLimit).trim();
      if (slice) {
        pages.push(slice);
      }
    }
    current = "";
  }

  if (current.trim()) {
    pages.push(current.trim());
  }

  return pages.length > 0 ? pages : [""];
}

function buildReaderPages(
  chapters: StoryChapter[],
  fallbackMarkdown: string,
  pageCharLimit = READER_PAGE_CHAR_LIMIT
): ReaderPageChunk[] {
  if (chapters.length === 0) {
    return splitMarkdownIntoPages(fallbackMarkdown, pageCharLimit).map(
      (content, index) => ({
        id: `fallback-${index}`,
        content,
        pageNumberInChapter: index + 1,
      })
    );
  }

  return chapters.flatMap((chapter) =>
    splitMarkdownIntoPages(chapter.content ?? "", pageCharLimit).map(
      (content, index) => ({
        id: `${chapter.id}-${index}`,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        content,
        pageNumberInChapter: index + 1,
      })
    )
  );
}

export default function ReaderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const storyId = searchParams.get("id");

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
  } = useStoryStore();

  const [loadingLayer, setLoadingLayer] = useState<number | null>(null);
  const [loadingDeepStepId, setLoadingDeepStepId] = useState<string | null>(null);
  const [streamingContent, setStreamingContent] = useState("");
  const [deepModeNotice, setDeepModeNotice] = useState("");
  const [todayTokenTotal, setTodayTokenTotal] = useState(0);
  const [showReaderMore, setShowReaderMore] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showBookInfo, setShowBookInfo] = useState(false);
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [showReaderSettings, setShowReaderSettings] = useState(false);
  const [readerDrawerOpen, setReaderDrawerOpen] = useState(false);
  const [readerMobileSheet, setReaderMobileSheet] = useState<
    "bookmarks" | "contents" | "more" | "settings" | null
  >(null);
  const [isExporting, setIsExporting] = useState(false);
  const [shareState, setShareState] = useState<{
    loading: boolean;
    revokeToken?: string;
    shareId?: string;
    shareUrl?: string;
  }>({
    loading: false,
  });
  const [activeChapterId, setActiveChapterId] = useState<string | undefined>();
  const [readerPageIndex, setReaderPageIndex] = useState(0);
  const [bookmarkNote, setBookmarkNote] = useState("");
  const [focusMode, setFocusMode] = useState(false);
  const [readerPageCharLimit, setReaderPageCharLimit] =
    useState(READER_PAGE_CHAR_LIMIT);
  const visitedRef = useRef<string | null>(null);
  const savedPageRef = useRef<string>("");
  const readerContextRef = useRef<string>("");
  const restoredContextRef = useRef<string>("");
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

  const currentStoryId = currentStory?.id;
  const currentLayer = currentStory?.currentLayer;
  const currentLayerProgress = currentLayer
    ? currentStory?.readingProgressByLayer?.[String(currentLayer)]
    : undefined;

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const updatePageLimit = () => {
      if (window.innerWidth < 640) {
        setReaderPageCharLimit(1200);
        return;
      }
      if (window.innerWidth < 1024) {
        setReaderPageCharLimit(2200);
        return;
      }
      setReaderPageCharLimit(3600);
    };

    updatePageLimit();
    window.addEventListener("resize", updatePageLimit);
    return () => window.removeEventListener("resize", updatePageLimit);
  }, []);

  useEffect(() => {
    if (!currentStoryId || !currentLayer) {
      return;
    }

    const contextKey = `${currentStoryId}:${currentLayer}`;
    if (readerContextRef.current === contextKey) {
      return;
    }
    readerContextRef.current = contextKey;
    restoredContextRef.current = "";
    setReaderPageIndex(currentLayerProgress?.pageIndex ?? 0);
    setActiveChapterId(
      currentLayerProgress?.chapterId ?? activeChaptersForHooks[0]?.id
    );
    restoredContextRef.current = contextKey;
  }, [
    activeChaptersForHooks,
    currentLayer,
    currentLayerProgress?.chapterId,
    currentLayerProgress?.pageIndex,
    currentStoryId,
  ]);

  useEffect(() => {
    const refreshTodayTokens = () => {
      getTokenUsageByPeriod("day")
        .then((entries) =>
          setTodayTokenTotal(
            entries.reduce((total, entry) => total + entry.totalTokens, 0)
          )
        )
        .catch(() => setTodayTokenTotal(0));
    };

    refreshTodayTokens();
    if (typeof window === "undefined") {
      return;
    }

    window.addEventListener(TOKEN_USAGE_UPDATED_EVENT, refreshTodayTokens);
    return () =>
      window.removeEventListener(TOKEN_USAGE_UPDATED_EVENT, refreshTodayTokens);
  }, [currentStory?.id]);

  const activeLayer = useMemo(
    () =>
      currentStory
        ? currentStory.layers.find((l) => l.level === currentStory.currentLayer) ??
          currentStory.layers[0]
        : undefined,
    [currentStory]
  );
  const activeDeepExploration = activeLayer?.deepExploration;
  const activeChapters = useMemo(
    () =>
      currentStory?.chapters?.filter(
        (chapter) => chapter.layerLevel === currentStory.currentLayer
      ) ?? [],
    [currentStory?.chapters, currentStory?.currentLayer]
  );
  const isStreaming =
    (loadingLayer !== null || loadingDeepStepId !== null) &&
    Boolean(streamingContent);
  const displayedMarkdown = isStreaming
    ? streamingContent
    : activeLayer?.content ?? "";
  const readerPages = useMemo(
    () => buildReaderPages(activeChapters, displayedMarkdown, readerPageCharLimit),
    [activeChapters, displayedMarkdown, readerPageCharLimit]
  );
  const clampedReaderPageIndex = Math.min(
    readerPageIndex,
    Math.max(0, readerPages.length - 1)
  );
  const currentReaderPage = readerPages[clampedReaderPageIndex] ?? readerPages[0];
  const isFinalReaderPage =
    readerPages.length > 0 && clampedReaderPageIndex >= readerPages.length - 1;
  const shelves = useMemo(() => generateStoryShelves(stories), [stories]);
  const rabbitHoleRecommendations = useMemo(
    () =>
      currentStory
        ? buildRabbitHoleRecommendations(currentStory, stories, shelves, 4)
        : [],
    [currentStory, shelves, stories]
  );
  useEffect(() => {
    const contextKey = `${currentStory?.id ?? ""}:${currentStory?.currentLayer ?? ""}`;
    if (
      !currentStory ||
      isStreaming ||
      readerPages.length === 0 ||
      restoredContextRef.current !== contextKey
    ) {
      return;
    }

    const page = readerPages[clampedReaderPageIndex];
    const progress =
      readerPages.length <= 1
        ? 1
        : clampedReaderPageIndex / Math.max(1, readerPages.length - 1);
    const saveKey = `${currentStory.id}:${currentStory.currentLayer}:${clampedReaderPageIndex}:${page?.chapterId ?? ""}`;
    if (savedPageRef.current === saveKey) {
      return;
    }
    savedPageRef.current = saveKey;

    setActiveChapterId(page?.chapterId ?? activeChapters[0]?.id);
    void updateLayerProgress(currentStory.id, {
      layerLevel: currentStory.currentLayer,
      chapterId: page?.chapterId ?? activeChapters[0]?.id,
      progress,
      pageIndex: clampedReaderPageIndex,
    });
  }, [
    activeChapters,
    clampedReaderPageIndex,
    currentStory,
    isStreaming,
    readerPages,
    updateLayerProgress,
  ]);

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

        await LLMUsageTracker.record({
          config: llmConfig,
          storyId: currentStory.id,
          layerLevel: level,
          mode: isDeepLayer ? "deep-outline" : "layer",
          inputTokens,
          outputTokens,
          inputText: currentStory.topic,
          outputText: layer.content,
        });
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
        await LLMUsageTracker.record({
          config: llmConfig!,
          storyId: story.id,
          layerLevel: layer.level,
          mode: usage.mode,
          inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens,
          inputText: story.topic,
          outputText: layer.content,
        });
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

  const handleRevokeShare = useCallback(async () => {
    if (!shareState.shareId) {
      return;
    }

    setShareState((current) => ({ ...current, loading: true }));
    await fetch(`/api/shares/${shareState.shareId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        revokeToken: shareState.revokeToken,
      }),
    });
    setShareState({
      loading: false,
      revokeToken: undefined,
      shareId: undefined,
      shareUrl: undefined,
    });
  }, [shareState.revokeToken, shareState.shareId]);

  const handleSelectChapter = useCallback(
    (chapter: StoryChapter) => {
      setActiveChapterId(chapter.id);
      setReaderPageIndex((current) => {
        const targetIndex = readerPages.findIndex(
          (page) => page.chapterId === chapter.id
        );
        return targetIndex >= 0 ? targetIndex : current;
      });
    },
    [readerPages]
  );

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
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentStory, handleSwitchLayer, toggleFavorite]);

  useEffect(() => {
    if (!readerDrawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [readerDrawerOpen]);

  if (!currentStory) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-500 dark:text-gray-400 font-sans">
            {t("reader.loading")}
          </div>
        </div>
      </div>
    );
  }

  if (!activeLayer) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center font-sans text-gray-500 dark:text-gray-400">
          {t("reader.loading")}
        </div>
      </div>
    );
  }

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
  const readerFontFamily =
    preferences.readerSettings.font === "noto-sans"
      ? READER_SANS_FONT_STACK
      : preferences.readerSettings.font === "custom" &&
        preferences.readerSettings.customFontFamily?.trim()
      ? preferences.readerSettings.customFontFamily
      : READER_SERIF_FONT_STACK;
  const publishLayerLabel =
    currentStory.layers.find((layer) => layer.level === currentStory.currentLayer)
      ?.codeName ?? "selected";
  const publishAuthorDefaults = {
    id: "local-author",
    displayName: preferences.profile.displayName || "Goose Book Author",
    themes: [],
  };
  const readerSettingsPanel = (
    <div className="rounded-[1.5rem] border border-[#E8DED8] bg-white p-3 shadow-[0_18px_34px_rgba(47,43,40,0.08)] dark:border-gray-700 dark:bg-gray-900">
      <div className="grid gap-3">
        <ReaderToolbar
          lang={lang}
          settings={preferences.readerSettings}
          onChange={setReaderSettings}
        />
        <div className="rounded-2xl border border-[#E8DED8] bg-[#FBF8F4] p-3 dark:border-gray-700 dark:bg-gray-800">
          <button
            type="button"
            onClick={() => setFocusMode((value) => !value)}
            className="rounded-2xl border border-[#E8DED8] bg-white px-4 py-2 text-left font-sans text-sm font-black text-[#2F2B28] hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            {focusMode
              ? lang === "zh"
                ? "退出专注阅读"
                : "Exit focus mode"
              : lang === "zh"
              ? "开启专注阅读"
              : "Enter focus mode"}
          </button>
          <p className="mt-2 px-1 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
            {lang === "zh"
              ? "开启后会隐藏目录和侧栏，把正文收窄到居中的阅读列，减少干扰。"
              : "Hides the table of contents and side panels, keeping a centered reading column with fewer distractions."}
          </p>
        </div>
      </div>
    </div>
  );
  const renderTocPanel = (afterSelect?: () => void) => (
    <>
      <div className="mb-3 font-sans text-xs uppercase tracking-wider text-gray-400">
        {lang === "zh" ? "目录" : "Contents"}
      </div>
      <ReaderToc
        chapters={activeChapters}
        activeChapterId={activeChapterId}
        onSelect={(chapterId) => {
          handleSelectChapter(chapterId);
          afterSelect?.();
        }}
      />
    </>
  );
  const bookmarkPanel = (
    <>
      <div className="mb-3 font-sans text-xs uppercase tracking-wider text-gray-400">
        {lang === "zh" ? "书签" : "Bookmarks"}
      </div>
      <div className="mb-4 rounded-2xl border border-[#E8DED8] bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
        <input
          value={bookmarkNote}
          onChange={(event) => setBookmarkNote(event.target.value)}
          placeholder={
            lang === "zh" ? "书签备注（可选）" : "Bookmark note (optional)"
          }
          className="mb-2 w-full rounded-xl border border-[#E8DED8] bg-[#F6F1EE] px-3 py-2 font-sans text-sm text-[#2F2B28] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        />
        <button
          type="button"
          onClick={() => void handleAddBookmark()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00]"
        >
          <BookmarkSimple size={17} weight="bold" />
          {lang === "zh" ? "加书签" : "Bookmark"}
        </button>
      </div>
      <BookmarkPanel
        bookmarks={(currentStory.bookmarks ?? []).filter(
          (bookmark) => bookmark.layerLevel === currentStory.currentLayer
        )}
        chapters={activeChapters}
        onDelete={(bookmarkId) => void removeBookmark(currentStory.id, bookmarkId)}
        onSelect={handleSelectBookmark}
      />
    </>
  );

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
      <div className="sticky top-0 z-30 -mx-4 mb-4 border-y border-[#E8DED8]/80 bg-[#F6F1EE]/92 px-4 py-2 backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/90 md:hidden">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="gb-focus-ring inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E8DED8] bg-white text-[#7D746D] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            aria-label={t("reader.back")}
          >
            <CaretLeft size={18} weight="bold" />
          </button>
          <div className="min-w-0 text-center">
            <div className="truncate font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
              {currentReaderPage?.chapterTitle ?? currentStory.title}
            </div>
            <div className="mt-0.5 font-sans text-[0.68rem] font-bold text-[#7D746D] dark:text-gray-400">
              <AnimatedValue
                value={`${clampedReaderPageIndex + 1}/${readerPages.length}`}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setReaderMobileSheet("more")}
            className="gb-focus-ring inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E8DED8] bg-white text-[#7D746D] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            aria-label={lang === "zh" ? "更多阅读操作" : "More reader actions"}
          >
            <DotsThree size={24} weight="bold" />
          </button>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#E8DED8] dark:bg-gray-800">
          <div
            className="h-full rounded-full bg-[#FBB929] transition-all"
            style={{
              width: `${
                readerPages.length <= 1
                  ? 100
                  : ((clampedReaderPageIndex + 1) / readerPages.length) * 100
              }%`,
            }}
          />
        </div>
      </div>
      {/* Desktop reader toolbar */}
      <div className="sticky top-16 z-30 -mx-4 mb-6 hidden border-y border-[#E8DED8]/80 bg-[#F6F1EE]/92 px-4 py-2 backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/90 md:block">
        <div className="mx-auto grid max-w-[1200px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="gb-focus-ring inline-flex h-10 items-center gap-2 rounded-full border border-[#E8DED8] bg-white px-4 font-sans text-sm font-bold text-[#7D746D] transition-colors hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            >
              <CaretLeft size={16} weight="bold" />
              {t("reader.back")}
            </button>
            <button
              type="button"
              onClick={() => setShowBookInfo(true)}
              className="gb-focus-ring inline-flex h-10 items-center rounded-full border border-[#E8DED8] bg-white px-4 font-sans text-sm font-bold text-[#7D746D] transition-colors hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            >
              <Info size={16} weight="bold" />
              <span className="ml-1">{lang === "zh" ? "信息" : "Info"}</span>
            </button>
          </div>
          <div className="min-w-0 text-center">
            <div className="truncate font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
              {currentStory.title}
            </div>
            <div className="mt-0.5 font-sans text-xs font-bold text-[#7D746D] dark:text-gray-400">
              <AnimatedValue
                value={`${clampedReaderPageIndex + 1} / ${readerPages.length}`}
              />{" "}
              · {publishLayerLabel}
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowReaderSettings((value) => !value)}
              className="gb-focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DED8] bg-white text-[#7D746D] transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
              aria-label={lang === "zh" ? "阅读设置" : "Reader settings"}
            >
              <GearSix size={18} weight="bold" />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowReaderMore((value) => !value)}
                className="gb-focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DED8] bg-white text-[#7D746D] transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                aria-label={lang === "zh" ? "更多阅读操作" : "More reader actions"}
              >
                <DotsThree size={24} weight="bold" />
              </button>
              {showReaderMore && (
                <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-[1.2rem] border border-[#E8DED8] bg-white p-2 font-sans text-sm font-bold shadow-[0_18px_44px_rgba(47,43,40,0.14)] dark:border-gray-700 dark:bg-gray-900">
                  <button
                    type="button"
                    onClick={() => void toggleFavorite(currentStory.id)}
                    className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-[#2F2B28] hover:bg-[#FFF5D6] dark:text-gray-100 dark:hover:bg-gray-800"
                  >
                    <Heart size={17} weight={currentStory.isFavorited ? "fill" : "bold"} />
                    {currentStory.isFavorited ? t("reader.unfavorite") : t("reader.favorite")}
                  </button>
                  <Link
                    href={`/workspace?storyId=${currentStory.id}`}
                    className="flex items-center gap-2 rounded-2xl px-3 py-2 text-[#2F2B28] hover:bg-[#FFF5D6] dark:text-gray-100 dark:hover:bg-gray-800"
                  >
                    <PencilSimpleLine size={17} weight="bold" />
                    {lang === "zh" ? "Open in Workspace" : "Open in Workspace"}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPublishDialog(true);
                      setShowReaderMore(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-[#2F2B28] hover:bg-[#FFF5D6] dark:text-gray-100 dark:hover:bg-gray-800"
                  >
                    <ShareNetwork size={17} weight="bold" />
                    {lang === "zh" ? "分享" : "Share"}
                  </button>
                  <div className="my-2 border-t border-[#E8DED8] dark:border-gray-700" />
                  <button
                    type="button"
                    onClick={() => setShowExportMenu((value) => !value)}
                    className="flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-[#2F2B28] hover:bg-[#FFF5D6] dark:text-gray-100 dark:hover:bg-gray-800"
                  >
                    <span className="inline-flex items-center gap-2">
                      <DownloadSimple size={17} weight="bold" />
                      {lang === "zh" ? "导出" : "Export"}
                    </span>
                    <CaretRight
                      size={14}
                      weight="bold"
                      className={showExportMenu ? "rotate-90 transition-transform" : "transition-transform"}
                    />
                  </button>
                  {showExportMenu && (
                    <div className="mt-1 grid gap-1 pl-5">
                      {[
                        ["epub", t("export.epub")],
                        ["pdf", t("export.pdf")],
                        ["kindle-epub", t("export.kindleEpub")],
                        ["markdown", t("export.markdown")],
                      ].map(([format, label]) => (
                        <button
                          key={format}
                          type="button"
                          onClick={() =>
                            handleExport(
                              format as "epub" | "pdf" | "kindle-epub" | "markdown"
                            )
                          }
                          className="block w-full rounded-2xl px-3 py-2 text-left text-[#7D746D] hover:bg-[#FFF5D6] hover:text-[#2F2B28] dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gray-100"
                        >
                          {isExporting ? t("export.downloading") : label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="mx-auto mt-2 h-1 max-w-[1200px] overflow-hidden rounded-full bg-[#E8DED8] dark:bg-gray-800">
          <div
            className="h-full rounded-full bg-[#FBB929] transition-all"
            style={{
              width: `${
                readerPages.length <= 1
                  ? 100
                  : ((clampedReaderPageIndex + 1) / readerPages.length) * 100
              }%`,
            }}
          />
        </div>
      </div>

      {/* Title */}
      <h1 className="max-w-4xl font-sans text-2xl font-black leading-tight text-[#2F2B28] dark:text-gray-100 sm:text-3xl md:hidden">
        {currentStory.title}
      </h1>
      <div className="mb-6 mt-3 flex flex-wrap items-center gap-3 text-sm font-sans text-[#7D746D] dark:text-gray-400">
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
              <AnimatedValue
                value={`${currentStory.tokenUsage.totalTokens.toLocaleString()} tokens`}
              />
            </span>
          </>
        )}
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
                <AnimatedValue value={activeDeepExploration.estimate.outlineTokens} />
              </span>
              <span className="rounded-full border border-goose-200 px-3 py-1 text-goose-700 dark:border-goose-700 dark:text-goose-300">
                {lang === "zh" ? "单章上限" : "Chapter cap"}{" "}
                <AnimatedValue value={activeDeepExploration.estimate.nextStepTokens} />
              </span>
              <span className="rounded-full border border-goose-200 px-3 py-1 text-goose-700 dark:border-goose-700 dark:text-goose-300">
                {lang === "zh" ? "预计总量" : "Projected"}{" "}
                <AnimatedValue
                  value={activeDeepExploration.estimate.projectedTotalTokens}
                />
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
                      {lang === "zh" ? "第 " : "Chapter "}
                      <AnimatedValue value={chapter.order} />
                      {lang === "zh" ? " 章" : ""}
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
                <AnimatedValue value={activeDeepExploration.estimate.outlineTokens} />
              </span>
              <span className="rounded-full border border-goose-200 px-3 py-1 text-goose-700 dark:border-goose-700 dark:text-goose-300">
                {lang === "zh" ? "单支上限" : "Branch cap"}{" "}
                <AnimatedValue value={activeDeepExploration.estimate.nextStepTokens} />
              </span>
              <span className="rounded-full border border-goose-200 px-3 py-1 text-goose-700 dark:border-goose-700 dark:text-goose-300">
                {lang === "zh" ? "今日累计" : "Today"}{" "}
                <AnimatedValue value={todayTokenTotal.toLocaleString()} />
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

      <div className="mb-4 hidden md:block xl:hidden">
        <button
          type="button"
          onClick={() => setReaderDrawerOpen(true)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#E8DED8] bg-white px-4 py-3 font-sans text-sm font-black text-[#2F2B28] shadow-[0_14px_30px_rgba(47,43,40,0.07)] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
        >
          <List size={18} weight="bold" />
          {lang === "zh" ? "目录与阅读设置" : "Contents and reading settings"}
        </button>
      </div>

      {readerDrawerOpen && (
        <div className="fixed inset-0 z-50 xl:hidden">
          <button
            type="button"
            aria-label={lang === "zh" ? "关闭阅读面板" : "Close reading panel"}
            className="absolute inset-0 bg-[#2F2B28]/35 backdrop-blur-sm"
            onClick={() => setReaderDrawerOpen(false)}
          />
          <aside className="relative h-full w-[min(22rem,88vw)] overflow-y-auto border-r border-[#E8DED8] bg-[#FBF8F4] px-4 py-5 shadow-[20px_0_44px_rgba(47,43,40,0.18)] dark:border-gray-700 dark:bg-gray-950">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
                  {lang === "zh" ? "阅读面板" : "Reading Panel"}
                </div>
                <div className="mt-1 font-sans text-lg font-black text-[#2F2B28] dark:text-gray-100">
                  {currentStory.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReaderDrawerOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DED8] bg-white text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                aria-label={lang === "zh" ? "关闭阅读面板" : "Close reading panel"}
              >
                <X size={18} weight="bold" />
              </button>
            </div>
            <div className="space-y-6">
              {readerSettingsPanel}
              <div>{renderTocPanel(() => setReaderDrawerOpen(false))}</div>
              <div>{bookmarkPanel}</div>
            </div>
          </aside>
        </div>
      )}

      <div className={`mb-8 grid gap-6 xl:grid-cols-[14rem_minmax(0,76ch)_14rem] xl:justify-center ${focusMode ? "xl:grid-cols-[minmax(0,82ch)]" : ""}`}>
        <aside className={`hidden xl:block xl:sticky xl:top-24 xl:self-start ${focusMode ? "xl:hidden" : ""}`}>
          {renderTocPanel()}
        </aside>

        <article className="bg-transparent px-1 py-4 shadow-none dark:bg-transparent sm:rounded-[1.25rem] sm:border sm:border-[#E8DED8]/70 sm:bg-[#FBF8F4] sm:px-10 sm:py-8 sm:shadow-none sm:dark:border-gray-800 sm:dark:bg-gray-900/70">
          {currentReaderPage?.chapterTitle && (
            <div className="mb-6 border-b border-[#E8DED8] pb-4 font-sans dark:border-gray-800">
              <div className="text-xs font-bold uppercase tracking-wider text-[#7D746D]">
                {lang === "zh" ? "当前章节" : "Current chapter"}
              </div>
              <h2 className="mt-1 text-lg font-black text-[#2F2B28] dark:text-gray-100">
                {currentReaderPage.chapterTitle}
              </h2>
              <div className="mt-1 text-xs font-semibold text-[#7D746D]">
                {lang === "zh"
                  ? "章节内第 "
                  : "Chapter page "}
                <AnimatedValue value={currentReaderPage.pageNumberInChapter} />
                {lang === "zh" ? " 页" : ""}
              </div>
            </div>
          )}
          <div
            className="story-content"
            style={{
              fontSize: `${fontSize}px`,
              fontFamily: readerFontFamily,
              lineHeight: preferences.readerSettings.lineHeight,
              letterSpacing: preferences.readerSettings.letterSpacing,
              textAlign: preferences.readerSettings.textAlign,
            }}
          >
            {isStreaming ? (
              <StreamingMarkdownRenderer
                markdown={displayedMarkdown}
                streaming={isStreaming}
              />
            ) : (
              <StreamingMarkdownRenderer
                markdown={currentReaderPage?.content ?? ""}
              />
            )}
          </div>
          <div className="mt-8 flex flex-col gap-3 border-t border-[#E8DED8] pt-5 font-sans sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
            <button
              type="button"
              onClick={() =>
                setReaderPageIndex((value) => Math.max(0, value - 1))
              }
              disabled={clampedReaderPageIndex === 0 || isStreaming}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#E8DED8] px-4 py-2 text-sm font-bold text-[#7D746D] transition-colors hover:text-[#2F2B28] disabled:opacity-40 dark:border-gray-700 dark:text-gray-300"
            >
              <CaretLeft size={16} weight="bold" />
              {lang === "zh" ? "上一页" : "Previous page"}
            </button>
            <div className="text-center text-xs font-bold uppercase tracking-wider text-[#7D746D]">
              <AnimatedValue
                value={`${clampedReaderPageIndex + 1} / ${readerPages.length}`}
              />
            </div>
            <button
              type="button"
              onClick={() =>
                setReaderPageIndex((value) =>
                  Math.min(readerPages.length - 1, value + 1)
                )
              }
              disabled={
                clampedReaderPageIndex >= readerPages.length - 1 || isStreaming
              }
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FBB929] px-4 py-2 text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00] disabled:opacity-40"
            >
              {lang === "zh" ? "下一页" : "Next page"}
              <CaretRight size={16} weight="bold" />
            </button>
          </div>
        </article>

        <aside className={`hidden xl:block xl:sticky xl:top-24 xl:self-start ${focusMode ? "xl:hidden" : ""}`}>
          {bookmarkPanel}
        </aside>
      </div>

      {isFinalReaderPage &&
        (rabbitHoleRecommendations.length > 0 ||
          currentStory.curiosityLinks.length > 0) && (
        <section className="mt-8 rounded-[1.75rem] border border-[#E8DED8] bg-white p-5 shadow-[0_18px_34px_rgba(47,43,40,0.06)] dark:border-gray-700 dark:bg-gray-900">
          <div className="mb-4">
            <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
              {lang === "zh" ? "也许可以继续漂向" : "You may also wander into"}
            </div>
            <h2 className="mt-1 font-sans text-xl font-black text-[#2F2B28] dark:text-gray-100">
              {lang === "zh" ? "兔子洞推荐与好奇链接" : "Rabbit-hole paths and curiosity links"}
            </h2>
          </div>
          <div className="mb-4">
            <GooseMessage tone="quiet">
              {lang === "zh"
                ? "这里只在故事最后一页出现：一部分来自你的书架，一部分来自 AI 为当前故事生成的新问题。"
                : "This appears only on the final story page: some paths come from your shelves, and some are AI-suggested new questions."}
            </GooseMessage>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {rabbitHoleRecommendations.map((item) => (
              <Link
                key={item.id}
                href={
                  item.storyId
                    ? `/reader?id=${item.storyId}`
                    : `/explore?topic=${encodeURIComponent(item.topic)}&source=curiosity-link&parentStoryId=${currentStory.id}`
                }
                className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800"
              >
                <div className="font-sans font-black text-[#2F2B28] dark:text-gray-100">
                  {item.title}
                </div>
                <div className="mt-2 text-sm text-[#7D746D] dark:text-gray-400">
                  {item.description}
                </div>
              </Link>
            ))}
            {currentStory.curiosityLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleCuriosityLink(link.toTopic)}
                className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 text-left transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800"
              >
                <div className="font-sans font-black text-[#2F2B28] dark:text-gray-100">
                  {link.toTopic}
                </div>
                <div className="mt-2 text-sm text-[#7D746D] dark:text-gray-400">
                  {link.linkText}
                </div>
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

      <PublishDialog
        authorDefaults={publishAuthorDefaults}
        layerLabel={publishLayerLabel}
        lang={lang}
        open={showPublishDialog}
        sharedLayer={currentStory.currentLayer}
        story={currentStory}
        onClose={() => setShowPublishDialog(false)}
        onPublished={(payload) => {
          setShareState((current) => ({
            ...current,
            loading: false,
            revokeToken: payload.revokeToken,
            shareId: payload.id,
            shareUrl: payload.shareUrl,
          }));
          setShowPublishDialog(false);
        }}
      />
      <div className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 grid grid-cols-5 gap-1 rounded-[1.45rem] border border-[#E8DED8] bg-white/94 p-1.5 shadow-[0_16px_34px_rgba(47,43,40,0.16)] backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/94 md:hidden">
        {[
          {
            key: "contents" as const,
            label: lang === "zh" ? "目录" : "Contents",
            icon: List,
          },
          {
            key: "settings" as const,
            label: lang === "zh" ? "字体" : "Font",
            icon: GearSix,
          },
          {
            key: "bookmarks" as const,
            label: lang === "zh" ? "书签" : "Mark",
            icon: BookmarkSimple,
          },
          {
            key: "contents" as const,
            label: lang === "zh" ? "进度" : "Progress",
            icon: CaretRight,
          },
          {
            key: "more" as const,
            label: lang === "zh" ? "更多" : "More",
            icon: DotsThree,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <button
              type="button"
              key={`${item.key}-${item.label}`}
              onClick={() => setReaderMobileSheet(item.key)}
              className="gb-focus-ring flex min-h-[3.25rem] flex-col items-center justify-center gap-1 rounded-2xl font-sans text-[0.66rem] font-black text-[#7D746D] transition-colors hover:bg-[#FFF5D6] hover:text-[#2F2B28] dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-gray-100"
            >
              <Icon size={19} weight="bold" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
      {showReaderSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2F2B28]/40 px-4 py-6 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-[2rem] border border-[#E8DED8] bg-white p-5 shadow-[0_28px_80px_rgba(47,43,40,0.22)] dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
                  {lang === "zh" ? "阅读设置" : "Reading Settings"}
                </div>
                <h2 className="mt-1 font-sans text-2xl font-black text-[#2F2B28] dark:text-gray-100">
                  {lang === "zh" ? "调整正文显示" : "Tune reading display"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowReaderSettings(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DED8] text-[#7D746D] transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:text-gray-300"
                aria-label={lang === "zh" ? "关闭" : "Close"}
              >
                <X size={18} weight="bold" />
              </button>
            </div>
            {readerSettingsPanel}
          </div>
        </div>
      )}
      {showBookInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2F2B28]/40 px-4 py-6 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-[2rem] border border-[#E8DED8] bg-white p-5 shadow-[0_28px_80px_rgba(47,43,40,0.22)] dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
                  {lang === "zh" ? "图书信息" : "Book Info"}
                </div>
                <h2 className="mt-1 font-sans text-2xl font-black text-[#2F2B28] dark:text-gray-100">
                  {currentStory.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowBookInfo(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DED8] text-[#7D746D] transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:text-gray-300"
                aria-label={lang === "zh" ? "关闭" : "Close"}
              >
                <X size={18} weight="bold" />
              </button>
            </div>
            <div className="grid gap-5 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <div className="rounded-[1.5rem] border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800">
                <div className="aspect-[3/4] rounded-[1.2rem] bg-[#FFF5D6] p-4 font-sans text-sm font-black text-[#2F2B28] shadow-inner dark:bg-gray-900 dark:text-gray-100">
                  <div className="line-clamp-6">{currentStory.title}</div>
                </div>
              </div>
              <div className="grid gap-3 font-sans text-sm">
                {[
                  [
                    lang === "zh" ? "创建时间" : "Created",
                    new Date(currentStory.createdAt).toLocaleString(
                      lang === "zh" ? "zh-CN" : "en-US"
                    ),
                  ],
                  [
                    lang === "zh" ? "上次修改" : "Last updated",
                    new Date(
                      currentStory.updatedAt ??
                        currentStory.lastReadAt ??
                        currentStory.createdAt
                    ).toLocaleString(lang === "zh" ? "zh-CN" : "en-US"),
                  ],
                  [lang === "zh" ? "当前层级" : "Layer", publishLayerLabel],
                  [
                    lang === "zh" ? "章节数" : "Chapters",
                    String(activeChapters.length || currentStory.layers.length),
                  ],
                  [
                    lang === "zh" ? "版本" : "Version",
                    currentStory.remixAttribution ? "Remix" : "Local draft",
                  ],
                  [
                    lang === "zh" ? "发布状态" : "Publishing",
                    shareState.shareUrl
                      ? lang === "zh"
                        ? "已创建分享页"
                        : "Share page created"
                      : lang === "zh"
                      ? "本地"
                      : "Local",
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
                  >
                    <div className="text-xs font-black uppercase tracking-[0.12em] text-[#7D746D] dark:text-gray-400">
                      {label}
                    </div>
                    <div className="mt-1 font-black text-[#2F2B28] dark:text-gray-100">
                      {value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      <BottomSheet
        open={readerMobileSheet === "contents"}
        title={lang === "zh" ? "目录与进度" : "Contents and Progress"}
        description={`${clampedReaderPageIndex + 1} / ${readerPages.length}`}
        onClose={() => setReaderMobileSheet(null)}
      >
        {renderTocPanel(() => setReaderMobileSheet(null))}
      </BottomSheet>
      <BottomSheet
        open={readerMobileSheet === "settings"}
        title={lang === "zh" ? "阅读设置" : "Reading Settings"}
        onClose={() => setReaderMobileSheet(null)}
      >
        {readerSettingsPanel}
      </BottomSheet>
      <BottomSheet
        open={readerMobileSheet === "bookmarks"}
        title={lang === "zh" ? "书签" : "Bookmarks"}
        onClose={() => setReaderMobileSheet(null)}
      >
        {bookmarkPanel}
      </BottomSheet>
      <BottomSheet
        open={readerMobileSheet === "more"}
        title={lang === "zh" ? "更多操作" : "More Actions"}
        onClose={() => setReaderMobileSheet(null)}
      >
        <div className="grid gap-3">
          <Link
            href={`/workspace?storyId=${currentStory.id}`}
            className="gb-button-secondary w-full"
            onClick={() => setReaderMobileSheet(null)}
          >
            <PencilSimpleLine size={18} weight="bold" />
            {lang === "zh" ? "在写作空间打开" : "Open in Workspace"}
          </Link>
          <button
            type="button"
            onClick={() => void toggleFavorite(currentStory.id)}
            className="gb-button-secondary w-full"
          >
            <Heart
              size={18}
              weight={currentStory.isFavorited ? "fill" : "bold"}
            />
            {currentStory.isFavorited
              ? t("reader.unfavorite")
              : t("reader.favorite")}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowPublishDialog(true);
              setReaderMobileSheet(null);
            }}
            className="gb-button-secondary w-full"
          >
            <ShareNetwork size={18} weight="bold" />
            {lang === "zh" ? "分享" : "Share"}
          </button>
          <div className="pt-2">
            <div className="mb-2 flex items-center gap-2 font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
              <DownloadSimple size={18} weight="bold" />
              {lang === "zh" ? "导出" : "Export"}
            </div>
          <div className="grid grid-cols-2 gap-2">
            {(["epub", "pdf", "kindle-epub", "markdown"] as const).map(
              (format) => (
                <button
                  type="button"
                  key={format}
                  onClick={() => void handleExport(format)}
                  className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-3 py-3 font-sans text-sm font-black text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                >
                  {format === "kindle-epub" ? "Kindle" : format.toUpperCase()}
                </button>
              )
            )}
          </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
