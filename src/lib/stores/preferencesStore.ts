import { create } from "zustand";
import type { Language, NarrativeStyle, UserPreferences, LLMConfig, Theme } from "@/types";
import {
  getPreferences,
  savePreferences,
  getLLMConfig,
  saveLLMConfig,
} from "@/lib/storage/localstorage";
import { t } from "@/lib/i18n";

function applyTheme(theme: Theme) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  const isDark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", isDark);
}

interface PreferencesState {
  preferences: UserPreferences;
  llmConfig: LLMConfig | null;
  isLoaded: boolean;

  // Actions
  loadPreferences: () => void;
  loadLLMConfig: () => Promise<void>;
  setUILanguage: (lang: Language) => void;
  setStoryLanguage: (lang: Language) => void;
  setFontSize: (size: number) => void;
  setNarrativeStylePreference: (style?: NarrativeStyle) => void;
  setPreferredDepth: (depth: number) => void;
  setTheme: (theme: Theme) => void;
  saveLLMConfigAction: (config: LLMConfig) => Promise<void>;
  incrementStoriesRead: () => void;
  addTimeSpent: (seconds: number) => void;
  t: (key: string) => string;
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  preferences: {
    id: "default",
    uiLanguage: "zh",
    storyLanguage: "zh",
    preferredDepth: 2,
    favoriteTopics: [],
    avoidedTopics: [],
    fontSize: 16,
    theme: "system",
    totalStoriesRead: 0,
    totalTimeSpent: 0,
  },
  llmConfig: null,
  isLoaded: false,

  loadPreferences: () => {
    const prefs = getPreferences();
    set({ preferences: prefs, isLoaded: true });
    applyTheme(prefs.theme);
    // Listen for system theme changes when using "system" theme
    if (typeof window !== "undefined") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", () => {
        if (get().preferences.theme === "system") {
          applyTheme("system");
        }
      });
    }
  },

  loadLLMConfig: async () => {
    const config = await getLLMConfig();
    set({ llmConfig: config });
  },

  setUILanguage: (lang) => {
    savePreferences({ uiLanguage: lang });
    set((state) => ({
      preferences: { ...state.preferences, uiLanguage: lang },
    }));
  },

  setStoryLanguage: (lang) => {
    savePreferences({ storyLanguage: lang });
    set((state) => ({
      preferences: { ...state.preferences, storyLanguage: lang },
    }));
  },

  setFontSize: (size) => {
    savePreferences({ fontSize: size });
    set((state) => ({
      preferences: { ...state.preferences, fontSize: size },
    }));
  },

  setNarrativeStylePreference: (style) => {
    savePreferences({ narrativeStylePreference: style });
    set((state) => ({
      preferences: { ...state.preferences, narrativeStylePreference: style },
    }));
  },

  setPreferredDepth: (depth) => {
    savePreferences({ preferredDepth: depth });
    set((state) => ({
      preferences: { ...state.preferences, preferredDepth: depth },
    }));
  },

  setTheme: (theme) => {
    savePreferences({ theme });
    set((state) => ({
      preferences: { ...state.preferences, theme },
    }));
    applyTheme(theme);
  },

  saveLLMConfigAction: async (config) => {
    await saveLLMConfig(config);
    set({ llmConfig: config });
  },

  incrementStoriesRead: () => {
    const current = get().preferences;
    const updated = { totalStoriesRead: current.totalStoriesRead + 1 };
    savePreferences(updated);
    set((state) => ({
      preferences: { ...state.preferences, ...updated },
    }));
  },

  addTimeSpent: (seconds) => {
    const current = get().preferences;
    const updated = { totalTimeSpent: current.totalTimeSpent + seconds };
    savePreferences(updated);
    set((state) => ({
      preferences: { ...state.preferences, ...updated },
    }));
  },

  t: (key) => t(key, get().preferences.uiLanguage),
}));
