import { create } from "zustand";
import type { Story, StoryLayer, CuriosityLink } from "@/types";
import {
  getAllStories,
  getFavoriteStories,
  getHistory,
  saveHistory,
  saveStory,
  type HistoryEntry,
} from "@/lib/storage";

interface StoryState {
  currentStory: Story | null;
  stories: Story[];
  favorites: Story[];
  history: HistoryEntry[];
  isGenerating: boolean;
  generatingContent: string;
  generatingProgress: number; // 0-1
  error: string | null;

  // Actions
  setCurrentStory: (story: Story | null) => void;
  loadStories: () => Promise<void>;
  loadFavorites: () => Promise<void>;
  loadHistory: () => Promise<void>;
  addStory: (story: Story) => Promise<void>;
  updateStory: (story: Story) => Promise<void>;
  toggleFavorite: (storyId: string) => Promise<void>;
  updateReadProgress: (storyId: string, progress: number) => Promise<void>;
  switchLayer: (storyId: string, level: number) => void;
  addLayerToStory: (storyId: string, layer: StoryLayer) => Promise<void>;
  setGenerating: (isGenerating: boolean, content?: string) => void;
  appendGeneratingContent: (token: string) => void;
  setGeneratingProgress: (progress: number) => void;
  setError: (error: string | null) => void;
  recordVisit: (story: Story) => Promise<void>;
}

export const useStoryStore = create<StoryState>((set, get) => ({
  currentStory: null,
  stories: [],
  favorites: [],
  history: [],
  isGenerating: false,
  generatingContent: "",
  generatingProgress: 0,
  error: null,

  setCurrentStory: (story) => set({ currentStory: story }),

  loadStories: async () => {
    const stories = await getAllStories();
    set({ stories: stories.reverse() }); // newest first
  },

  loadFavorites: async () => {
    const favorites = await getFavoriteStories();
    set({ favorites });
  },

  loadHistory: async () => {
    const history = await getHistory();
    set({ history });
  },

  addStory: async (story) => {
    await saveStory(story);
    set((state) => ({ stories: [story, ...state.stories] }));
  },

  updateStory: async (story) => {
    await saveStory(story);
    set((state) => ({
      stories: state.stories.map((s) => (s.id === story.id ? story : s)),
      currentStory:
        state.currentStory?.id === story.id ? story : state.currentStory,
      favorites: state.favorites.map((s) =>
        s.id === story.id ? story : s
      ),
    }));
  },

  toggleFavorite: async (storyId) => {
    const state = get();
    const story = state.stories.find((s) => s.id === storyId);
    if (!story) return;

    const updated = { ...story, isFavorited: !story.isFavorited };
    await saveStory(updated);

    set((state) => ({
      stories: state.stories.map((s) => (s.id === storyId ? updated : s)),
      currentStory:
        state.currentStory?.id === storyId ? updated : state.currentStory,
      favorites: updated.isFavorited
        ? [...state.favorites, updated]
        : state.favorites.filter((s) => s.id !== storyId),
    }));
  },

  updateReadProgress: async (storyId, progress) => {
    const state = get();
    const story = state.stories.find((s) => s.id === storyId);
    if (!story) return;

    const updated = {
      ...story,
      readProgress: Math.max(story.readProgress, progress),
      lastReadAt: new Date().toISOString(),
    };
    await saveStory(updated);

    set((state) => ({
      stories: state.stories.map((s) => (s.id === storyId ? updated : s)),
      currentStory:
        state.currentStory?.id === storyId ? updated : state.currentStory,
    }));
  },

  switchLayer: (storyId, level) => {
    set((state) => {
      const story = state.stories.find((s) => s.id === storyId);
      if (!story) return state;

      const updated = { ...story, currentLayer: level };
      return {
        stories: state.stories.map((s) => (s.id === storyId ? updated : s)),
        currentStory:
          state.currentStory?.id === storyId ? updated : state.currentStory,
      };
    });
  },

  addLayerToStory: async (storyId, layer) => {
    const state = get();
    const story = state.stories.find((s) => s.id === storyId);
    if (!story) return;

    // Replace existing layer of same level or add new
    const existingIndex = story.layers.findIndex(
      (l) => l.level === layer.level
    );
    const layers =
      existingIndex >= 0
        ? story.layers.map((l, i) => (i === existingIndex ? layer : l))
        : [...story.layers, layer];

    const updated = {
      ...story,
      layers: layers.sort((a, b) => a.level - b.level),
      currentLayer: layer.level,
    };
    await saveStory(updated);

    set((state) => ({
      stories: state.stories.map((s) => (s.id === storyId ? updated : s)),
      currentStory:
        state.currentStory?.id === storyId ? updated : state.currentStory,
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
    set((state) => ({
      history: [entry, ...state.history.filter((item) => item.storyId !== story.id)],
    }));
  },
}));
