"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CaretRight } from "@phosphor-icons/react";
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
const SURFACE_CLASS = "gb-surface p-5";
const SOFT_SURFACE_CLASS = "gb-surface-soft p-4";
const SECTION_LABEL_CLASS =
  "mb-3 text-sm font-sans font-black text-[#2F2B28] dark:text-gray-100";
const MUTED_TEXT_CLASS = "text-sm font-sans text-[#7D746D] dark:text-gray-300";
const CHIP_ACTIVE_CLASS = "bg-[#FBB929] text-[#2F2B28] shadow-[0_8px_18px_rgba(232,155,0,0.16)]";
const CHIP_INACTIVE_CLASS =
  "border border-[#E8DED8] bg-white text-[#7D746D] hover:border-[#FBB929] hover:bg-[#FFF5D6] hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800";

interface JourneyDashboardProps {
  embedded?: boolean;
}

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

export function JourneyDashboard({ embedded = false }: JourneyDashboardProps) {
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

  const handleSelectNode = (_node: KnowledgeNode) => {
    // Selection is handled inside KnowledgeGraphCanvas so node clicks inspect
    // details without navigating away from the graph.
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

  const pageTitle =
    activeTab === "journal"
      ? t("journey.titleJournal")
      : activeTab === "graph"
      ? t("journey.titleGraph")
      : t("journey.titlePaths");
  const pageSubtitle =
    activeTab === "journal"
      ? t("journey.subtitleJournal")
      : activeTab === "graph"
      ? t("journey.subtitleGraph")
      : t("journey.subtitlePaths");

  return (
    <div
      className={
        embedded
          ? ""
          : "mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8"
      }
    >
      <div className="mb-8 flex flex-col gap-4">
        <div>
          <h1 className="mb-3 font-sans text-3xl font-black text-[#2F2B28] dark:text-gray-100">
            {pageTitle}
          </h1>
          <p className="text-sm font-sans leading-6 text-[#7D746D] dark:text-gray-300">
            {pageSubtitle}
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
            <section className={SURFACE_CLASS}>
              <div className={SECTION_LABEL_CLASS}>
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
                      className="gb-button-secondary rounded-full px-3 py-1.5"
                    >
                      {t("journey.exportPath")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("graph")}
                      className="gb-button-secondary rounded-full px-3 py-1.5"
                    >
                      {t("journey.openGraph")}
                    </button>
                  </div>
                </>
              ) : (
                <div className={MUTED_TEXT_CLASS}>
                  {t("journey.empty")}
                </div>
              )}
            </section>

            <section className={SURFACE_CLASS}>
              <div className={SECTION_LABEL_CLASS}>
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
                    className="gb-button-secondary mt-4 rounded-full px-3 py-1.5"
                  >
                    {t("journey.exportPath")}
                  </button>
                </>
              ) : (
                <div className={MUTED_TEXT_CLASS}>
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
              className="gb-input w-full"
            />
          </div>

          {topFields.length > 0 && (
            <section className={`mb-6 ${SURFACE_CLASS}`}>
              <div className={SECTION_LABEL_CLASS}>
                {t("journey.recentFields")}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setJournalTag("")}
                  className={`rounded-full px-3 py-1 text-sm font-sans ${
                    !journalTag
                      ? CHIP_ACTIVE_CLASS
                      : CHIP_INACTIVE_CLASS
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
                        ? CHIP_ACTIVE_CLASS
                        : CHIP_INACTIVE_CLASS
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
                  className="gb-surface block p-5 transition-all hover:-translate-y-0.5 hover:border-[#FBB929] hover:shadow-[0_24px_54px_rgba(47,43,40,0.12)]"
                >
                  <div className="mb-2 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-[#2F2B28] dark:text-gray-100">
                        {entry.title}
                      </div>
                      <div className="mt-1 text-sm text-[#7D746D] dark:text-gray-400">
                        {entry.topic}
                      </div>
                    </div>
                    <div className="text-xs font-sans text-[#9F948B] dark:text-gray-500">
                      {new Date(entry.lastReadAt).toLocaleDateString(
                        preferences.uiLanguage === "zh" ? "zh-CN" : "en-US"
                      )}
                    </div>
                  </div>
                  <div className="mb-3 text-sm text-[#7D746D] dark:text-gray-300">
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
                <div className="gb-surface-soft flex flex-col gap-3 p-4 font-sans text-sm text-[#7D746D] dark:text-gray-300 sm:flex-row sm:items-center sm:justify-between">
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
                      className="gb-button-secondary rounded-full px-3 py-1.5 disabled:opacity-40"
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
                      className="gb-button-primary rounded-full px-3 py-1.5 disabled:opacity-40"
                    >
                      {preferences.uiLanguage === "zh" ? "下一页" : "Next"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-[1.5rem] border border-dashed border-[#D8C8BD] bg-[#FBF8F4] p-10 text-center text-[#7D746D] dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400">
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
                      ? CHIP_ACTIVE_CLASS
                      : CHIP_INACTIVE_CLASS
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
            <div className="rounded-[1.5rem] border border-dashed border-[#D8C8BD] bg-[#FBF8F4] p-10 text-center text-[#7D746D] dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400">
              {t("journey.graphEmpty")}
            </div>
          )}
        </>
      )}

      {activeTab === "paths" && (
        <>
          <section className={`mb-8 ${SURFACE_CLASS}`}>
            <div className={SECTION_LABEL_CLASS}>
              {t("journey.pathBuilder")}
            </div>
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
              <input
                value={learningGoal}
                onChange={(event) => setLearningGoal(event.target.value)}
                placeholder={t("journey.pathGoalPlaceholder")}
                className="gb-input w-full"
              />
              <button
                type="button"
                onClick={() => void handleGeneratePath()}
                className="gb-button-primary px-5 py-3"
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
                  className={SURFACE_CLASS}
                >
                  <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="font-semibold text-[#2F2B28] dark:text-gray-100">
                        {path.goal}
                      </div>
                      <div className="mt-1 text-xs font-sans text-[#7D746D] dark:text-gray-400">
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
                      className="gb-button-secondary rounded-full px-3 py-1.5"
                    >
                      {t("journey.pathExport")}
                    </button>
                  </div>

                  <div className="space-y-3">
                    {path.steps.map((step, index) => (
                      <div
                        key={step.id}
                        className={SOFT_SURFACE_CLASS}
                      >
                        <div className="mb-2 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                          <div>
                            <div className="font-medium text-[#2F2B28] dark:text-gray-100">
                              {index + 1}. {step.topic}
                            </div>
                            <div className="mt-1 text-sm text-[#7D746D] dark:text-gray-300">
                              {step.note}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenPathStep(path, index)}
                            className="gb-button-secondary rounded-full px-3 py-1.5"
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
                          <span className="rounded-full border border-[#E8DED8] bg-white px-3 py-1 text-xs font-sans font-black text-[#7D746D] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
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
            <div className="rounded-[1.5rem] border border-dashed border-[#D8C8BD] bg-[#FBF8F4] p-10 text-center text-[#7D746D] dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400">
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
    <div className="gb-metric-card p-5">
      <div className="text-sm font-sans text-[#7D746D] dark:text-gray-400">{label}</div>
      <div className="mt-2 text-2xl font-black text-[#2F2B28] dark:text-gray-100">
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
      className={`rounded-full px-3 py-1.5 text-sm font-sans font-black transition-all ${
        active
          ? CHIP_ACTIVE_CLASS
          : CHIP_INACTIVE_CLASS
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
          <span className="rounded-full border border-[#E8DED8] bg-[#FFF5D6] px-3 py-1 text-sm font-sans font-black text-[#2F2B28] dark:border-goose-800/40 dark:bg-goose-900/20 dark:text-goose-200">
            {step.topic}
          </span>
          {index < path.length - 1 && (
            <CaretRight
              aria-hidden="true"
              size={14}
              weight="bold"
              className="text-[#A89D95] dark:text-gray-500"
            />
          )}
        </div>
      ))}
    </div>
  );
}
