import { v4 as uuid } from "uuid";
import { create } from "zustand";
import { getLayerByLevel } from "@/constants";
import type {
  BookProject,
  CuriosityJournalEntry,
  DailyCuriosity,
  DailyDriftState,
  KnowledgeGraphSnapshot,
  LearningPath,
  Story,
  StoryBookmark,
  StoryFeedbackKind,
  StoryLayer,
  StoryReadingProgress,
  StoryShelf,
  TopicSubmission,
} from "@/types";
import {
  deleteBookmark,
  deleteStoryShelf,
  deleteStory,
  getAllStories,
  getBookProjects,
  getCuriosityJournal,
  getDailyCuriosities,
  getDailyDriftState,
  getFavoriteStories,
  getHistory,
  getKnowledgeGraphs,
  getLearningPaths,
  getStoryShelves,
  getTopicSubmissions,
  saveCuriosityJournalEntry,
  saveDailyCuriosity,
  saveDailyDriftState,
  saveBookmark,
  saveBookProject,
  saveHistory,
  saveKnowledgeGraph,
  saveLearningPath,
  saveReadingProgress,
  saveStory,
  saveStoryShelf,
  saveTopicSubmission,
  deleteBookProject,
  type HistoryEntry,
} from "@/lib/storage";
import {
  normalizeStoryForStorage,
  removeStoryBookmark,
  repairStorageIntegrity,
  updateStoryReadingProgress,
  upsertStoryBookmark,
} from "@/lib/services/storageRepair";
import {
  createStoryFromBookProject,
  normalizeBookProject,
} from "@/lib/services/writingPipeline";
import { queueCloudSync } from "@/lib/services/cloudSyncScheduler";

interface StoryState {
  currentStory: Story | null;
  stories: Story[];
  favorites: Story[];
  history: HistoryEntry[];
  journal: CuriosityJournalEntry[];
  dailyCuriosities: DailyCuriosity[];
  dailyDriftState: DailyDriftState[];
  topicSubmissions: TopicSubmission[];
  knowledgeGraphs: KnowledgeGraphSnapshot[];
  learningPaths: LearningPath[];
  shelves: StoryShelf[];
  bookProjects: BookProject[];
  isGenerating: boolean;
  generatingContent: string;
  generatingProgress: number;
  error: string | null;
  setCurrentStory: (story: Story | null) => void;
  loadStories: () => Promise<void>;
  loadFavorites: () => Promise<void>;
  loadHistory: () => Promise<void>;
  loadJournal: () => Promise<void>;
  loadDailyCuriosities: () => Promise<void>;
  loadDailyDriftState: () => Promise<void>;
  loadTopicSubmissions: () => Promise<void>;
  loadKnowledgeGraphs: () => Promise<void>;
  loadLearningPaths: () => Promise<void>;
  loadShelves: () => Promise<void>;
  loadBookProjects: () => Promise<void>;
  addStory: (story: Story) => Promise<void>;
  updateStory: (story: Story) => Promise<void>;
  submitStoryFeedback: (storyId: string, kind: StoryFeedbackKind) => Promise<void>;
  saveDailyCuriosityAction: (dailyCuriosity: DailyCuriosity) => Promise<void>;
  saveDailyDriftStateAction: (dailyDriftState: DailyDriftState) => Promise<void>;
  saveKnowledgeGraphAction: (
    knowledgeGraph: KnowledgeGraphSnapshot
  ) => Promise<void>;
  saveLearningPathAction: (learningPath: LearningPath) => Promise<void>;
  saveShelfAction: (shelf: StoryShelf) => Promise<void>;
  saveBookProjectAction: (bookProject: BookProject) => Promise<void>;
  deleteShelfAction: (shelfId: string) => Promise<void>;
  deleteBookProjectAction: (bookProjectId: string) => Promise<void>;
  deleteStoryAction: (storyId: string) => Promise<void>;
  submitTopicSuggestion: (
    topic: string,
    language: TopicSubmission["language"],
    tags?: string[]
  ) => Promise<void>;
  toggleFavorite: (storyId: string) => Promise<void>;
  updateReadProgress: (storyId: string, progress: number) => Promise<void>;
  switchLayer: (storyId: string, level: number) => void;
  addLayerToStory: (storyId: string, layer: StoryLayer) => Promise<void>;
  addBookmark: (
    storyId: string,
    bookmark: Omit<StoryBookmark, "id" | "storyId" | "createdAt">
  ) => Promise<void>;
  removeBookmark: (storyId: string, bookmarkId: string) => Promise<void>;
  updateLayerProgress: (
    storyId: string,
    progress: Omit<StoryReadingProgress, "storyId" | "updatedAt">
  ) => Promise<void>;
  setGenerating: (isGenerating: boolean, content?: string) => void;
  appendGeneratingContent: (token: string) => void;
  setGeneratingProgress: (progress: number) => void;
  setError: (error: string | null) => void;
  recordVisit: (story: Story) => Promise<void>;
}

function queueStorySync(reason: string, debounceMs?: number) {
  queueCloudSync(reason, { mode: "upload", debounceMs });
}

export const useStoryStore = create<StoryState>((set, get) => ({
  currentStory: null,
  stories: [],
  favorites: [],
  history: [],
  journal: [],
  dailyCuriosities: [],
  dailyDriftState: [],
  topicSubmissions: [],
  knowledgeGraphs: [],
  learningPaths: [],
  shelves: [],
  bookProjects: [],
  isGenerating: false,
  generatingContent: "",
  generatingProgress: 0,
  error: null,

  setCurrentStory: (story) => set({ currentStory: story }),

  loadStories: async () => {
    await repairStorageIntegrity();
    const stories = (await getAllStories()).map(normalizeStoryForStorage);
    set({ stories: stories.reverse() });
  },

  loadFavorites: async () => {
    const favorites = await getFavoriteStories();
    set({ favorites });
  },

  loadHistory: async () => {
    const history = await getHistory();
    set({ history });
  },

  loadJournal: async () => {
    const journal = await getCuriosityJournal();
    set({ journal });
  },

  loadDailyCuriosities: async () => {
    const dailyCuriosities = await getDailyCuriosities();
    set({ dailyCuriosities });
  },

  loadDailyDriftState: async () => {
    const dailyDriftState = await getDailyDriftState();
    set({ dailyDriftState });
  },

  loadTopicSubmissions: async () => {
    const topicSubmissions = await getTopicSubmissions();
    set({ topicSubmissions });
  },

  loadKnowledgeGraphs: async () => {
    const knowledgeGraphs = await getKnowledgeGraphs();
    set({ knowledgeGraphs });
  },

  loadLearningPaths: async () => {
    const learningPaths = await getLearningPaths();
    set({ learningPaths });
  },

  loadShelves: async () => {
    const shelves = await getStoryShelves();
    set({ shelves });
  },

  loadBookProjects: async () => {
    const bookProjects = (await getBookProjects()).map(normalizeBookProject);
    set({ bookProjects });
  },

  addStory: async (story) => {
    const normalizedStory = normalizeStoryForStorage(story);
    await saveStory(normalizedStory);
    const journalEntry = buildJournalEntry(normalizedStory);
    await saveCuriosityJournalEntry(journalEntry);
    queueStorySync("story added");

    set((state) => ({
      stories: [normalizedStory, ...state.stories],
      journal: [
        journalEntry,
        ...state.journal.filter((entry) => entry.storyId !== normalizedStory.id),
      ],
    }));
  },

  updateStory: async (story) => {
    const normalizedStory = normalizeStoryForStorage(story);
    await saveStory(normalizedStory);
    const existingJournal = get().journal.find(
      (entry) => entry.storyId === normalizedStory.id
    );
    const journalEntry = buildJournalEntry(normalizedStory, existingJournal);
    await saveCuriosityJournalEntry(journalEntry);
    queueStorySync("story updated");

    set((state) => ({
      stories: state.stories.map((item) =>
        item.id === normalizedStory.id ? normalizedStory : item
      ),
      currentStory:
        state.currentStory?.id === normalizedStory.id
          ? normalizedStory
          : state.currentStory,
      favorites: state.favorites.map((item) =>
        item.id === normalizedStory.id ? normalizedStory : item
      ),
      journal: state.journal.map((entry) =>
        entry.storyId === normalizedStory.id ? journalEntry : entry
      ),
    }));
  },

  submitStoryFeedback: async (storyId, kind) => {
    const story = get().stories.find((item) => item.id === storyId);
    if (!story) {
      return;
    }

    const updated: Story = {
      ...story,
      feedback: [
        ...story.feedback,
        {
          id: uuid(),
          kind,
          createdAt: new Date().toISOString(),
        },
      ],
    };

    await get().updateStory(updated);
  },

  saveDailyCuriosityAction: async (dailyCuriosity) => {
    await saveDailyCuriosity(dailyCuriosity);
    queueStorySync("daily curiosity changed");
    set((state) => ({
      dailyCuriosities: [
        dailyCuriosity,
        ...state.dailyCuriosities.filter((entry) => entry.id !== dailyCuriosity.id),
      ],
    }));
  },

  saveDailyDriftStateAction: async (dailyDriftState) => {
    await saveDailyDriftState(dailyDriftState);
    queueStorySync("daily drift changed");
    set((state) => ({
      dailyDriftState: [
        dailyDriftState,
        ...state.dailyDriftState.filter((entry) => entry.id !== dailyDriftState.id),
      ],
    }));
  },

  saveKnowledgeGraphAction: async (knowledgeGraph) => {
    await saveKnowledgeGraph(knowledgeGraph);
    queueStorySync("knowledge graph changed");
    set((state) => ({
      knowledgeGraphs: [
        knowledgeGraph,
        ...state.knowledgeGraphs.filter((entry) => entry.id !== knowledgeGraph.id),
      ],
    }));
  },

  saveLearningPathAction: async (learningPath) => {
    await saveLearningPath(learningPath);
    queueStorySync("learning path changed");
    set((state) => ({
      learningPaths: [
        learningPath,
        ...state.learningPaths.filter((entry) => entry.id !== learningPath.id),
      ],
    }));
  },

  saveShelfAction: async (shelf) => {
    await saveStoryShelf(shelf);
    queueStorySync("shelf changed");
    set((state) => ({
      shelves: [
        shelf,
        ...state.shelves.filter((entry) => entry.id !== shelf.id),
      ],
    }));
  },

  saveBookProjectAction: async (bookProject) => {
    const normalizedProject = normalizeBookProject(bookProject);
    const workspaceStory = normalizeStoryForStorage(
      createStoryFromBookProject(normalizedProject)
    );
    const existingJournal = get().journal.find(
      (entry) => entry.storyId === workspaceStory.id
    );
    const journalEntry = buildJournalEntry(workspaceStory, existingJournal);
    await saveBookProject(normalizedProject);
    await saveStory(workspaceStory);
    await saveCuriosityJournalEntry(journalEntry);
    queueStorySync("workspace draft autosaved", 20000);
    set((state) => ({
      bookProjects: [
        normalizedProject,
        ...state.bookProjects.filter((entry) => entry.id !== normalizedProject.id),
      ].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
      stories: [
        workspaceStory,
        ...state.stories.filter((entry) => entry.id !== workspaceStory.id),
      ],
      currentStory:
        state.currentStory?.id === workspaceStory.id
          ? workspaceStory
          : state.currentStory,
      favorites: state.favorites.map((entry) =>
        entry.id === workspaceStory.id ? workspaceStory : entry
      ),
      journal: [
        journalEntry,
        ...state.journal.filter((entry) => entry.storyId !== workspaceStory.id),
      ],
    }));
  },

  deleteShelfAction: async (shelfId) => {
    await deleteStoryShelf(shelfId);
    queueStorySync("shelf deleted");
    set((state) => ({
      shelves: state.shelves.filter((entry) => entry.id !== shelfId),
    }));
  },

  deleteBookProjectAction: async (bookProjectId) => {
    await deleteBookProject(bookProjectId);
    await deleteStory(`workspace-${bookProjectId}`);
    set((state) => ({
      bookProjects: state.bookProjects.filter(
        (entry) => entry.id !== bookProjectId
      ),
      stories: state.stories.filter(
        (entry) => entry.id !== `workspace-${bookProjectId}`
      ),
      favorites: state.favorites.filter(
        (entry) => entry.id !== `workspace-${bookProjectId}`
      ),
      currentStory:
        state.currentStory?.id === `workspace-${bookProjectId}`
          ? null
          : state.currentStory,
      journal: state.journal.filter(
        (entry) => entry.storyId !== `workspace-${bookProjectId}`
      ),
      history: state.history.filter(
        (entry) => entry.storyId !== `workspace-${bookProjectId}`
      ),
    }));
  },

  deleteStoryAction: async (storyId) => {
    await deleteStory(storyId);
    const updatedShelves = get().shelves.map((shelf) => ({
      ...shelf,
      storyIds: shelf.storyIds.filter((id) => id !== storyId),
      updatedAt: shelf.storyIds.includes(storyId)
        ? new Date().toISOString()
        : shelf.updatedAt,
    }));
    await Promise.all(
      updatedShelves
        .filter((shelf) => get().shelves.some((entry) =>
          entry.id === shelf.id && entry.storyIds.includes(storyId)
        ))
        .map((shelf) => saveStoryShelf(shelf))
    );
    queueStorySync("story deleted");
    set((state) => ({
      stories: state.stories.filter((entry) => entry.id !== storyId),
      favorites: state.favorites.filter((entry) => entry.id !== storyId),
      currentStory:
        state.currentStory?.id === storyId ? null : state.currentStory,
      journal: state.journal.filter((entry) => entry.storyId !== storyId),
      history: state.history.filter((entry) => entry.storyId !== storyId),
      shelves: updatedShelves,
    }));
  },

  submitTopicSuggestion: async (topic, language, tags = []) => {
    const trimmedTopic = topic.trim();
    if (!trimmedTopic) {
      return;
    }

    const entry: TopicSubmission = {
      id: uuid(),
      topic: trimmedTopic,
      language,
      tags,
      createdAt: new Date().toISOString(),
      status: "candidate",
    };
    await saveTopicSubmission(entry);
    queueStorySync("topic suggestion submitted");
    set((state) => ({
      topicSubmissions: [entry, ...state.topicSubmissions],
    }));
  },

  toggleFavorite: async (storyId) => {
    const state = get();
    const story =
      state.stories.find((item) => item.id === storyId) ??
      (state.currentStory?.id === storyId ? state.currentStory : null);
    if (!story) {
      return;
    }

    const updated = normalizeStoryForStorage({
      ...story,
      isFavorited: !story.isFavorited,
      updatedAt: new Date().toISOString(),
    });
    await saveStory(updated);
    const favorites = await getFavoriteStories();
    queueStorySync("favorite changed");

    set((state) => ({
      stories: state.stories.some((item) => item.id === storyId)
        ? state.stories.map((item) => (item.id === storyId ? updated : item))
        : [updated, ...state.stories],
      currentStory:
        state.currentStory?.id === storyId ? updated : state.currentStory,
      favorites,
    }));
  },

  updateReadProgress: async (storyId, progress) => {
    const story = get().stories.find((item) => item.id === storyId);
    if (!story) {
      return;
    }

    const updated = updateStoryReadingProgress(story, {
      storyId,
      layerLevel: story.currentLayer,
      progress: Math.min(1, Math.max(0, progress)),
      updatedAt: new Date().toISOString(),
    });
    await get().updateStory(updated);
  },

  switchLayer: (storyId, level) => {
    const story = get().stories.find((item) => item.id === storyId);
    if (!story) {
      return;
    }

    const updated = normalizeStoryForStorage({
      ...story,
      currentLayer: level,
      updatedAt: new Date().toISOString(),
    });
    void saveStory(updated);
    queueStorySync("story layer switched");

    set((state) => ({
      stories: state.stories.map((item) =>
        item.id === storyId ? updated : item
      ),
      currentStory:
        state.currentStory?.id === storyId ? updated : state.currentStory,
    }));
  },

  addLayerToStory: async (storyId, layer) => {
    const story = get().stories.find((item) => item.id === storyId);
    if (!story) {
      return;
    }

    const existingIndex = story.layers.findIndex(
      (candidate) => candidate.level === layer.level
    );
    const layers =
      existingIndex >= 0
        ? story.layers.map((candidate, index) =>
            index === existingIndex ? layer : candidate
          )
        : [...story.layers, layer];

    const updated = normalizeStoryForStorage({
      ...story,
      layers: layers.sort((left, right) => left.level - right.level),
      currentLayer: layer.level,
      updatedAt: new Date().toISOString(),
    });
    await get().updateStory(updated);
  },

  addBookmark: async (storyId, bookmarkInput) => {
    const story = get().stories.find((item) => item.id === storyId);
    if (!story) {
      return;
    }

    const bookmark: StoryBookmark = {
      ...bookmarkInput,
      id: uuid(),
      storyId,
      createdAt: new Date().toISOString(),
    };
    await saveBookmark(bookmark);
    await get().updateStory(upsertStoryBookmark(story, bookmark));
  },

  removeBookmark: async (storyId, bookmarkId) => {
    const story = get().stories.find((item) => item.id === storyId);
    if (!story) {
      return;
    }

    await deleteBookmark(bookmarkId);
    await get().updateStory(removeStoryBookmark(story, bookmarkId));
  },

  updateLayerProgress: async (storyId, progressInput) => {
    const story = get().stories.find((item) => item.id === storyId);
    if (!story) {
      return;
    }

    const progress: StoryReadingProgress = {
      ...progressInput,
      storyId,
      progress: Math.min(1, Math.max(0, progressInput.progress)),
      updatedAt: new Date().toISOString(),
    };
    await saveReadingProgress(progress);
    const updated = normalizeStoryForStorage(
      updateStoryReadingProgress(story, progress)
    );
    await saveStory(updated);
    queueStorySync("reading progress changed", 15000);
    set((state) => ({
      stories: state.stories.map((item) =>
        item.id === storyId ? updated : item
      ),
      currentStory:
        state.currentStory?.id === storyId ? updated : state.currentStory,
      favorites: state.favorites.map((item) =>
        item.id === storyId ? updated : item
      ),
    }));
  },

  setGenerating: (isGenerating, content = "") =>
    set({ isGenerating, generatingContent: content, generatingProgress: 0 }),

  appendGeneratingContent: (token) =>
    set((state) => ({
      generatingContent: state.generatingContent + token,
    })),

  setGeneratingProgress: (progress) => set({ generatingProgress: progress }),

  setError: (error) => set({ error }),

  recordVisit: async (story) => {
    const entry: HistoryEntry = {
      storyId: story.id,
      topic: story.topic,
      title: story.title,
      language: story.language,
      currentLayer: story.currentLayer,
      readProgress: story.readProgress,
      visitedAt: new Date().toISOString(),
      estimatedReadTime: story.estimatedReadTime,
      narrativeStyle: story.narrativeStyle,
    };
    await saveHistory(entry);

    const journalEntry = buildJournalEntry(story, {
      ...buildJournalEntry(story),
      lastReadAt: new Date().toISOString(),
    });
    await saveCuriosityJournalEntry(journalEntry);
    queueStorySync("story visited");

    set((state) => ({
      history: [entry, ...state.history.filter((item) => item.storyId !== story.id)],
      journal: [
        journalEntry,
        ...state.journal.filter((item) => item.storyId !== story.id),
      ],
    }));
  },
}));

function buildJournalEntry(
  story: Story,
  previous?: CuriosityJournalEntry
): CuriosityJournalEntry {
  const activeLayer = story.layers.find((layer) => layer.level === story.currentLayer);
  const summarySource = story.layers[0]?.content ?? activeLayer?.content ?? story.title;

  return {
    id: previous?.id ?? story.id,
    storyId: story.id,
    topic: story.topic,
    title: story.title,
    summary: summarySource.slice(0, 180),
    tags: story.tags,
    layer: getLayerByLevel(story.currentLayer).code,
    narrativeStyle: story.narrativeStyleName ?? story.narrativeStyle,
    sourceType: story.sourceType ?? "manual",
    parentStoryId: story.parentStoryId,
    createdAt: previous?.createdAt ?? story.createdAt,
    lastReadAt: story.lastReadAt ?? new Date().toISOString(),
  };
}
