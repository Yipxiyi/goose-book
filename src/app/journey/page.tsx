"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { resolveStoryLanguage } from "@/constants";
import { KnowledgeGraphCanvas } from "@/components/journey/KnowledgeGraphCanvas";
import {
  buildKnowledgeGraph,
  buildStoryExplorationPath,
  exportExplorationPathToMarkdown,
  exportLearningPathToMarkdown,
  generateLearningPath,
  getLongestExplorationPath,
} from "@/lib/services";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import type { KnowledgeGraphViewMode, KnowledgeNode, LearningPath } from "@/types";

type JourneyTab = "journal" | "graph" | "paths";
const JOURNAL_PAGE_SIZE = 8;

function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function JourneyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { preferences, t } = usePreferencesStore();
  const {
    journal,
    knowledgeGraphs,
    learningPaths,
    loadJournal,
    loadKnowledgeGraphs,
    loadLearningPaths,
    loadStories,
    saveKnowledgeGraphAction,
    saveLearningPathAction,
    stories,
  } = useStoryStore();

  const queryStoryId = searchParams.get("storyId") ?? "";
  const initialView = (searchParams.get("view") as KnowledgeGraphViewMode | null) ?? "all";
  const initialTab: JourneyTab = queryStoryId ? "graph" : "journal";

  const [activeTab, setActiveTab] = useState<JourneyTab>(initialTab);
  const [search, setSearch] = useState("");
  const [journalTag, setJournalTag] = useState("");
  const [journalPage, setJournalPage] = useState(1);
  const [graphViewMode, setGraphViewMode] = useState<KnowledgeGraphViewMode>(initialView);
  const [graphTag, setGraphTag] = useState("");
  const [learningGoal, setLearningGoal] = useState("");
  const [pathSavedMessage, setPathSavedMessage] = useState("");

  useEffect(() => {
    void Promise.all([
      loadStories(),
      loadJournal(),
      loadKnowledgeGraphs(),
      loadLearningPaths(),
    ]);
  }, [loadJournal, loadKnowledgeGraphs, loadLearningPaths, loadStories]);

  const storyLanguage = resolveStoryLanguage(
    preferences.storyLanguagePreference,
    preferences.uiLanguage
  );

  const tags = useMemo(
    () =>
      Array.from(new Set(journal.flatMap((entry) => entry.tags))).sort((left, right) =>
        left.localeCompare(right)
      ),
    [journal]
  );

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return journal.filter((entry) => {
      const matchesQuery =
        !query ||
        entry.topic.toLowerCase().includes(query) ||
        entry.title.toLowerCase().includes(query);
      const matchesTag = !journalTag || entry.tags.includes(journalTag);
      return matchesQuery && matchesTag;
    });
  }, [journal, journalTag, search]);
  const totalJournalPages = Math.max(
    1,
    Math.ceil(filteredEntries.length / JOURNAL_PAGE_SIZE)
  );
  const paginatedEntries = useMemo(
    () =>
      filteredEntries.slice(
        (journalPage - 1) * JOURNAL_PAGE_SIZE,
        journalPage * JOURNAL_PAGE_SIZE
      ),
    [filteredEntries, journalPage]
  );

  useEffect(() => {
    setJournalPage(1);
  }, [journalTag, search]);

  useEffect(() => {
    setJournalPage((current) => Math.min(current, totalJournalPages));
  }, [totalJournalPages]);

  const currentStoryPath = useMemo(() => {
    if (!queryStoryId) {
      return [];
    }
    return buildStoryExplorationPath(queryStoryId, stories);
  }, [queryStoryId, stories]);

  const longestPath = useMemo(() => getLongestExplorationPath(stories), [stories]);

  const graphSnapshot = useMemo(
    () =>
      buildKnowledgeGraph({
        stories,
        journal,
        viewMode: graphViewMode,
        focusStoryId: graphViewMode === "current-story" ? queryStoryId : undefined,
        focusTag: graphViewMode === "tag" ? graphTag : undefined,
      }),
    [graphTag, graphViewMode, journal, queryStoryId, stories]
  );

  useEffect(() => {
    const existing = knowledgeGraphs.find((entry) => entry.id === graphSnapshot.id);
    const changed =
      !existing ||
      existing.nodeCount !== graphSnapshot.nodeCount ||
      existing.edgeCount !== graphSnapshot.edgeCount;
    if (changed) {
      void saveKnowledgeGraphAction(graphSnapshot);
    }
  }, [graphSnapshot, knowledgeGraphs, saveKnowledgeGraphAction]);

  const topFields = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of journal) {
      for (const tag of entry.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }

    return Array.from(counts.entries())
      .sort((left, right) => right[1] - left[1])
      .slice(0, 5);
  }, [journal]);

  const handleSelectNode = (node: KnowledgeNode) => {
    if (node.type === "tag") {
      setActiveTab("graph");
      setGraphViewMode("tag");
      setGraphTag(node.label);
      return;
    }

    const storyId = node.storyIds[0];
    if (node.type === "story" && storyId) {
      router.push(`/reader?id=${storyId}`);
      return;
    }

    if (storyId) {
      router.push(`/reader?id=${storyId}`);
      return;
    }

    router.push(`/explore?topic=${encodeURIComponent(node.label)}`);
  };

  const handleGeneratePath = async () => {
    const goal = learningGoal.trim();
    if (!goal) {
      return;
    }

    const path = generateLearningPath({
      goal,
      stories,
      journal,
      language: storyLanguage,
    });
    await saveLearningPathAction(path);
    setLearningGoal("");
    setActiveTab("paths");
    setPathSavedMessage(t("journey.pathSaved"));
    window.setTimeout(() => setPathSavedMessage(""), 2000);
  };

  const handleOpenPathStep = (path: LearningPath, stepIndex: number) => {
    const step = path.steps[stepIndex];
    if (step.storyId) {
      router.push(`/reader?id=${step.storyId}`);
      return;
    }

    router.push(
      `/explore?topic=${encodeURIComponent(step.topic)}&tags=${step.tags.join(",")}`
    );
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4">
        <div>
          <h1 className="mb-3 text-3xl font-bold text-gray-800 dark:text-gray-100">
            {t("journey.title")}
          </h1>
          <p className="text-sm font-sans text-gray-500 dark:text-gray-400">
            {t("journey.graphHint")}
          </p>
        </div>
        <div>
          <div className="flex flex-wrap gap-2">
            <TabButton
              active={activeTab === "journal"}
              label={t("journey.tabJournal")}
              onClick={() => setActiveTab("journal")}
            />
            <TabButton
              active={activeTab === "graph"}
              label={t("journey.tabGraph")}
              onClick={() => setActiveTab("graph")}
            />
            <TabButton
              active={activeTab === "paths"}
              label={t("journey.tabPaths")}
              onClick={() => setActiveTab("paths")}
            />
          </div>
          <p className="mt-3 max-w-3xl text-sm font-sans leading-6 text-gray-500 dark:text-gray-400">
            {activeTab === "journal"
              ? preferences.uiLanguage === "zh"
                ? "日记会按时间记录你读过、生成过和继续探索过的故事，适合回看自己的好奇轨迹。"
                : "Journal records what you read, generated, and continued over time, so you can revisit your curiosity trail."
              : activeTab === "graph"
              ? preferences.uiLanguage === "zh"
                ? "图谱把故事、标签和问题之间的关系画出来，适合发现相邻主题。"
                : "Graph maps relationships between stories, tags, and questions, helping you find nearby themes."
              : preferences.uiLanguage === "zh"
              ? "路径会把一组故事整理成可继续推进的学习路线，适合围绕一个目标深入阅读。"
              : "Paths turn related stories into a learning route that can continue toward a goal."}
          </p>
        </div>
      </div>

      <section className="mb-8 grid gap-4 sm:grid-cols-3">
        <MetricCard label={t("journey.tabJournal")} value={journal.length.toString()} />
        <MetricCard label={t("journey.graphTitle")} value={graphSnapshot.nodeCount.toString()} />
        <MetricCard label={t("journey.savedPaths")} value={learningPaths.length.toString()} />
      </section>

      {activeTab === "journal" && (
        <>
          <div className="mb-8 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
              <div className="mb-3 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
                {t("journey.currentPath")}
              </div>
              {currentStoryPath.length > 0 ? (
                <>
                  <PathPreview path={currentStoryPath} />
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          "current-story-path.md",
                          exportExplorationPathToMarkdown(
                            t("journey.currentPath"),
                            currentStoryPath
                          )
                        )
                      }
                      className="rounded-full border border-gray-200 px-3 py-1.5 text-sm font-sans text-gray-600 dark:border-gray-600 dark:text-gray-200"
                    >
                      {t("journey.exportPath")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("graph")}
                      className="rounded-full border border-goose-200 px-3 py-1.5 text-sm font-sans text-goose-700 dark:border-goose-700 dark:text-goose-300"
                    >
                      {t("journey.openGraph")}
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {t("journey.empty")}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
              <div className="mb-3 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
                {t("journey.longestPath")}
              </div>
              {longestPath.length > 0 ? (
                <>
                  <PathPreview path={longestPath} />
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        "longest-exploration-path.md",
                        exportExplorationPathToMarkdown(
                          t("journey.longestPath"),
                          longestPath
                        )
                      )
                    }
                    className="mt-4 rounded-full border border-gray-200 px-3 py-1.5 text-sm font-sans text-gray-600 dark:border-gray-600 dark:text-gray-200"
                  >
                    {t("journey.exportPath")}
                  </button>
                </>
              ) : (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {t("journey.empty")}
                </div>
              )}
            </section>
          </div>

          <div className="mb-8">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("journey.searchPlaceholder")}
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-sans text-gray-800 focus:border-goose-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </div>

          {topFields.length > 0 && (
            <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
              <div className="mb-3 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
                {t("journey.recentFields")}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setJournalTag("")}
                  className={`rounded-full px-3 py-1 text-sm font-sans ${
                    !journalTag
                      ? "bg-goose-500 text-white"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-200"
                  }`}
                >
                  {t("journey.all")}
                </button>
                {tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setJournalTag(tag)}
                    className={`rounded-full px-3 py-1 text-sm font-sans ${
                      journalTag === tag
                        ? "bg-goose-500 text-white"
                        : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-200"
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </section>
          )}

          {filteredEntries.length > 0 ? (
            <div className="space-y-4">
              {paginatedEntries.map((entry) => (
                <Link
                  key={entry.storyId}
                  href={`/reader?id=${entry.storyId}`}
                  className="block rounded-2xl border border-gray-200 bg-white p-5 transition-colors hover:border-goose-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-goose-700"
                >
                  <div className="mb-2 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-gray-800 dark:text-gray-100">
                        {entry.title}
                      </div>
                      <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {entry.topic}
                      </div>
                    </div>
                    <div className="text-xs font-sans text-gray-400 dark:text-gray-500">
                      {new Date(entry.lastReadAt).toLocaleDateString(
                        preferences.uiLanguage === "zh" ? "zh-CN" : "en-US"
                      )}
                    </div>
                  </div>
                  <div className="mb-3 text-sm text-gray-600 dark:text-gray-300">
                    {entry.summary}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {entry.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-goose-50 px-3 py-1 text-xs font-sans text-goose-700 dark:bg-goose-900/20 dark:text-goose-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </Link>
              ))}
              {filteredEntries.length > JOURNAL_PAGE_SIZE && (
                <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 font-sans text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    {preferences.uiLanguage === "zh"
                      ? `第 ${journalPage} / ${totalJournalPages} 页，共 ${filteredEntries.length} 条`
                      : `Page ${journalPage} of ${totalJournalPages}, ${filteredEntries.length} entries`}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setJournalPage((page) => Math.max(1, page - 1))
                      }
                      disabled={journalPage <= 1}
                      className="rounded-full border border-gray-200 px-3 py-1.5 disabled:opacity-40 dark:border-gray-600"
                    >
                      {preferences.uiLanguage === "zh" ? "上一页" : "Previous"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setJournalPage((page) =>
                          Math.min(totalJournalPages, page + 1)
                        )
                      }
                      disabled={journalPage >= totalJournalPages}
                      className="rounded-full bg-goose-500 px-3 py-1.5 text-white disabled:opacity-40"
                    >
                      {preferences.uiLanguage === "zh" ? "下一页" : "Next"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-gray-500 dark:border-gray-700 dark:text-gray-400">
              {t("journey.empty")}
            </div>
          )}
        </>
      )}

      {activeTab === "graph" && (
        <>
          <section className="mb-6 flex flex-wrap gap-2">
            <TabButton
              active={graphViewMode === "all"}
              label={t("journey.graphAll")}
              onClick={() => setGraphViewMode("all")}
            />
            <TabButton
              active={graphViewMode === "7d"}
              label={t("journey.graph7d")}
              onClick={() => setGraphViewMode("7d")}
            />
            <TabButton
              active={graphViewMode === "30d"}
              label={t("journey.graph30d")}
              onClick={() => setGraphViewMode("30d")}
            />
            <TabButton
              active={graphViewMode === "current-story"}
              label={t("journey.graphCurrent")}
              onClick={() => setGraphViewMode("current-story")}
            />
            <TabButton
              active={graphViewMode === "tag"}
              label={t("journey.graphTag")}
              onClick={() => setGraphViewMode("tag")}
            />
          </section>

          {graphViewMode === "tag" && (
            <section className="mb-6 flex flex-wrap gap-2">
              {tags.slice(0, 12).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setGraphTag(tag)}
                  className={`rounded-full px-3 py-1 text-sm font-sans ${
                    graphTag === tag
                      ? "bg-goose-500 text-white"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-200"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </section>
          )}

          {graphSnapshot.nodes.length > 0 ? (
            <KnowledgeGraphCanvas
              snapshot={graphSnapshot}
              highlightStoryIds={currentStoryPath.map((step) => step.storyId)}
              onSelectNode={handleSelectNode}
              labels={{
                legend: t("journey.graphLegend"),
                hover: t("journey.graphHover"),
                hoverEmpty: t("journey.graphHoverEmpty"),
                topNodes: t("journey.graphTopNodes"),
                topic: t("journey.graphTopic"),
                story: t("journey.graphStory"),
                tag: t("journey.graphTagLabel"),
                reset: t("journey.graphReset"),
                linkedStories: t("journey.graphLinkedStories"),
                aggregatedSuffix: t("journey.graphAggregated"),
              }}
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-gray-500 dark:border-gray-700 dark:text-gray-400">
              {t("journey.graphEmpty")}
            </div>
          )}
        </>
      )}

      {activeTab === "paths" && (
        <>
          <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
            <div className="mb-3 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
              {t("journey.pathBuilder")}
            </div>
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
              <input
                value={learningGoal}
                onChange={(event) => setLearningGoal(event.target.value)}
                placeholder={t("journey.pathGoalPlaceholder")}
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-sans text-gray-800 focus:border-goose-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              />
              <button
                type="button"
                onClick={() => void handleGeneratePath()}
                className="rounded-2xl bg-goose-500 px-5 py-3 text-sm font-sans text-white"
              >
                {t("journey.pathGenerate")}
              </button>
            </div>
            {pathSavedMessage && (
              <div className="mt-3 text-sm font-sans text-goose-700 dark:text-goose-300">
                {pathSavedMessage}
              </div>
            )}
          </section>

          {learningPaths.length > 0 ? (
            <div className="space-y-4">
              {learningPaths.map((path) => (
                <section
                  key={path.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="font-semibold text-gray-800 dark:text-gray-100">
                        {path.goal}
                      </div>
                      <div className="mt-1 text-xs font-sans text-gray-500 dark:text-gray-400">
                        {t("journey.pathSourceStories")}: {path.sourceStoryIds.length}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          `${path.goal}.md`,
                          exportLearningPathToMarkdown(path)
                        )
                      }
                      className="rounded-full border border-gray-200 px-3 py-1.5 text-sm font-sans text-gray-600 dark:border-gray-600 dark:text-gray-200"
                    >
                      {t("journey.pathExport")}
                    </button>
                  </div>

                  <div className="space-y-3">
                    {path.steps.map((step, index) => (
                      <div
                        key={step.id}
                        className="rounded-2xl border border-gray-100 px-4 py-4 dark:border-gray-700"
                      >
                        <div className="mb-2 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                          <div>
                            <div className="font-medium text-gray-800 dark:text-gray-100">
                              {index + 1}. {step.topic}
                            </div>
                            <div className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                              {step.note}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenPathStep(path, index)}
                            className="rounded-full border border-goose-200 px-3 py-1.5 text-sm font-sans text-goose-700 dark:border-goose-700 dark:text-goose-300"
                          >
                            {step.generated
                              ? t("journey.pathOpenStory")
                              : t("journey.pathGenerateStory")}
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {step.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-goose-50 px-3 py-1 text-xs font-sans text-goose-700 dark:bg-goose-900/20 dark:text-goose-300"
                            >
                              {tag}
                            </span>
                          ))}
                          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-sans text-gray-500 dark:bg-gray-700 dark:text-gray-300">
                            {step.generated
                              ? t("journey.pathOpenStory")
                              : t("journey.pathOnDemand")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-gray-500 dark:border-gray-700 dark:text-gray-400">
              {t("journey.pathEmpty")}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
      <div className="text-sm font-sans text-gray-500 dark:text-gray-400">{label}</div>
      <div className="mt-2 text-2xl font-bold text-gray-800 dark:text-gray-100">
        {value}
      </div>
    </div>
  );
}

function TabButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-sm font-sans ${
        active
          ? "bg-goose-500 text-white"
          : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-200"
      }`}
    >
      {label}
    </button>
  );
}

function PathPreview({
  path,
}: {
  path: Array<{ storyId: string; title: string; topic: string }>;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {path.map((step, index) => (
        <div key={step.storyId} className="flex items-center gap-2">
          <span className="rounded-full bg-goose-50 px-3 py-1 text-sm font-sans text-goose-700 dark:bg-goose-900/20 dark:text-goose-300">
            {step.topic}
          </span>
          {index < path.length - 1 && (
            <span className="text-gray-400 dark:text-gray-500">→</span>
          )}
        </div>
      ))}
    </div>
  );
}
