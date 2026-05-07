"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import {
  StoryEngine,
  buildStoryExplorationPath,
  createTokenUsageRecord,
  exportExplorationPathToMarkdown,
} from "@/lib/services";
import { ExportService } from "@/lib/services/exportService";
import { LAYERS, getLayerByLevel, getNarrativeStyleName } from "@/constants";
import type { Story, StoryLayer, Language } from "@/types";
import { saveTokenUsage } from "@/lib/storage";
import { marked } from "marked";
import DOMPurify from "dompurify";

const FEEDBACK_KEYS = [
  "upvote",
  "downvote",
  "too-shallow",
  "too-deep",
  "not-interesting",
  "fact-questionable",
  "style-mismatch",
] as const;

export default function ReaderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const storyId = searchParams.get("id");
  const contentRef = useRef<HTMLDivElement>(null);

  const { narrativeStylePresets, preferences, t, llmConfig } =
    usePreferencesStore();
  const {
    currentStory,
    setCurrentStory,
    stories,
    loadStories,
    toggleFavorite,
    updateReadProgress,
    switchLayer,
    addLayerToStory,
    recordVisit,
    submitStoryFeedback,
  } = useStoryStore();

  const [loadingLayer, setLoadingLayer] = useState<number | null>(null);
  const [streamingContent, setStreamingContent] = useState("");
  const [showExport, setShowExport] = useState(false);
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
  const visitedRef = useRef<string | null>(null);

  const lang = preferences.uiLanguage;
  const fontSize = preferences.fontSize;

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
      updateReadProgress(currentStory.id, Math.min(1, progress));
    };

    const el = contentRef.current;
    el?.addEventListener("scroll", handleScroll);
    return () => el?.removeEventListener("scroll", handleScroll);
  }, [currentStory, updateReadProgress]);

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
        const { inputTokens, layer, outputTokens } =
          await engine.generateAdditionalLayer(
          currentStory,
          level,
          (token) => setStreamingContent((prev) => prev + token)
        );

        await addLayerToStory(currentStory.id, layer);

        await saveTokenUsage(
          createTokenUsageRecord({
            config: llmConfig,
            storyId: currentStory.id,
            layerLevel: level,
            mode: "layer",
            inputTokens,
            outputTokens,
            inputText: currentStory.topic,
            outputText: layer.content,
          })
        );
      } catch (err) {
        console.error("Failed to generate layer:", err);
      } finally {
        setLoadingLayer(null);
        setStreamingContent("");
      }
    },
    [currentStory, llmConfig, switchLayer, addLayerToStory]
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
    async (format: "epub" | "pdf" | "markdown") => {
      if (!currentStory) return;

      const exportService = new ExportService();
      const config = {
        format,
        includeCuriosityLinks: true,
        includeMetadata: true,
      };

      try {
        if (format === "markdown") {
          const md = await exportService.exportToMarkdown(currentStory, config);
          const blob = new Blob([md], { type: "text/markdown" });
          exportService.downloadFile(blob, `${currentStory.title}.md`);
        } else if (format === "epub") {
          const blob = await exportService.exportToEpub(currentStory, config);
          exportService.downloadFile(blob, `${currentStory.title}.xhtml`);
        } else {
          const blob = await exportService.exportToPdf(currentStory, config);
          exportService.downloadFile(blob, `${currentStory.title}.html`);
        }
      } catch (err) {
        console.error("Export failed:", err);
      }

      setShowExport(false);
    },
    [currentStory]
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

  const renderedContent = renderMarkdown(
    loadingLayer !== null && streamingContent
      ? streamingContent
      : activeLayer?.content ?? ""
  );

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
                  {t("export.epub")}
                </button>
                <button
                  onClick={() => handleExport("pdf")}
                  className="w-full px-4 py-2 text-left text-sm font-sans hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  {t("export.pdf")}
                </button>
                <button
                  onClick={() => handleExport("markdown")}
                  className="w-full px-4 py-2 text-left text-sm font-sans hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  {t("export.markdown")}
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

      {/* Story content */}
      <div
        ref={contentRef}
        className="story-content mb-8"
        style={{ fontSize: `${fontSize}px` }}
        dangerouslySetInnerHTML={{ __html: renderedContent }}
      />

      {/* Streaming cursor */}
      {loadingLayer !== null && streamingContent && (
        <span className="streaming-cursor" />
      )}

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

function renderMarkdown(content: string): string {
  if (!content) return "";
  const rawHtml = marked.parse(content, { async: false }) as string;
  return DOMPurify.sanitize(rawHtml);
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
