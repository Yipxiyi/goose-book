import { create } from "zustand";
import type {
  ApiProfile,
  DeepExplorationPreferences,
  Language,
  LLMConfig,
  NarrativeStyle,
  NarrativeStylePreset,
  ReaderSettings,
  SyncMode,
  StorageMode,
  StoryLanguagePreference,
  Theme,
  UserPreferences,
} from "@/types";
import {
  activateApiProfile,
  deleteNarrativeStylePreset,
  deleteApiProfile,
  getApiProfiles,
  getLLMConfig,
  getNarrativeStylePresets,
  getPreferences,
  saveLLMConfig,
  savePreferences,
  setSyncMode as persistSyncMode,
  testLLMConnection,
  upsertNarrativeStylePreset,
  upsertApiProfile,
} from "@/lib/storage/localstorage";
import { queueCloudSync } from "@/lib/services/cloudSyncScheduler";
import { getStorageMode } from "@/lib/storage";
import { t } from "@/lib/i18n";

function applyTheme(theme: Theme) {
  if (typeof window === "undefined") {
    return;
  }

  const root = document.documentElement;
  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  root.classList.toggle("dark", isDark);
}

interface PreferencesState {
  preferences: UserPreferences;
  apiProfiles: ApiProfile[];
  narrativeStylePresets: NarrativeStylePreset[];
  llmConfig: LLMConfig | null;
  storageMode: StorageMode;
  isLoaded: boolean;
  loadPreferences: () => Promise<void>;
  loadLLMConfig: () => Promise<void>;
  refreshStorageMode: () => Promise<void>;
  setUILanguage: (lang: Language) => void;
  setStoryLanguagePreference: (preference: StoryLanguagePreference) => void;
  setUserProfile: (profile: Partial<UserPreferences["profile"]>) => void;
  setFontSize: (size: number) => void;
  setNarrativeStylePreference: (style?: NarrativeStyle) => void;
  setPreferredDepth: (depth: number) => void;
  setTheme: (theme: Theme) => void;
  setDailyCuriosityAutoRefresh: (enabled: boolean) => void;
  setSyncMode: (syncMode: SyncMode) => void;
  setDeepExplorationPreferences: (
    preferences: Partial<DeepExplorationPreferences>
  ) => void;
  setReaderSettings: (settings: Partial<ReaderSettings>) => void;
  saveLLMConfigAction: (config: LLMConfig) => Promise<void>;
  upsertApiProfileAction: (
    profile: Omit<ApiProfile, "createdAt" | "updatedAt">
  ) => Promise<void>;
  activateApiProfileAction: (profileId: string) => Promise<void>;
  deleteApiProfileAction: (profileId: string) => Promise<void>;
  testApiProfileAction: (
    profile: LLMConfig & { id?: string }
  ) => Promise<{ success: boolean; error?: string }>;
  upsertNarrativeStylePresetAction: (
    preset: Omit<NarrativeStylePreset, "createdAt" | "updatedAt"> & {
      createdAt?: string;
    }
  ) => void;
  deleteNarrativeStylePresetAction: (presetId: string) => void;
  incrementStoriesRead: () => void;
  addTimeSpent: (seconds: number) => void;
  t: (key: string) => string;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  id: "default",
  uiLanguage: "zh",
  syncMode: "local",
  profile: {
    displayName: "",
  },
  storyLanguagePreference: "follow-ui",
  preferredDepth: 2,
  favoriteTopics: [],
  avoidedTopics: [],
  fontSize: 16,
  theme: "system",
  totalStoriesRead: 0,
  totalTimeSpent: 0,
  dailyCuriosityAutoRefresh: false,
  deepExploration: {
    lowCostMode: true,
    autoContinue: false,
    maxTokensPerRequest: 2200,
    dailyTokenWarning: 12000,
  },
  readerSettings: {
    font: "system-serif",
    lineHeight: 1.6,
    letterSpacing: "normal",
    textAlign: "left",
  },
};

function syncRuntimeState(
  preferences: UserPreferences,
  apiProfiles: ApiProfile[],
  storageMode: StorageMode
) {
  const activeProfile = apiProfiles.find((profile) => profile.isActive) ?? null;

  return {
    preferences,
    apiProfiles,
    llmConfig: activeProfile
      ? {
          provider: activeProfile.provider,
          apiKey: activeProfile.apiKey,
          endpoint: activeProfile.endpoint,
          model: activeProfile.model,
          maxTokens: activeProfile.maxTokens,
        }
      : null,
    storageMode,
  };
}

function queueSettingsSync(reason: string) {
  queueCloudSync(reason, { mode: "upload" });
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  preferences: DEFAULT_PREFERENCES,
  apiProfiles: [],
  narrativeStylePresets: [],
  llmConfig: null,
  storageMode: "memory",
  isLoaded: false,

  loadPreferences: async () => {
    const [preferences, apiProfiles, storageMode] = await Promise.all([
      Promise.resolve(getPreferences()),
      getApiProfiles(),
      getStorageMode(),
    ]);
    const narrativeStylePresets = getNarrativeStylePresets();

    set({
      ...syncRuntimeState(preferences, apiProfiles, storageMode),
      narrativeStylePresets,
      isLoaded: true,
    });
    applyTheme(preferences.theme);
  },

  loadLLMConfig: async () => {
    const [llmConfig, apiProfiles] = await Promise.all([
      getLLMConfig(),
      getApiProfiles(),
    ]);

    set({
      llmConfig,
      apiProfiles,
      narrativeStylePresets: getNarrativeStylePresets(),
    });
  },

  refreshStorageMode: async () => {
    set({ storageMode: await getStorageMode() });
  },

  setUILanguage: (lang) => {
    savePreferences({ uiLanguage: lang });
    queueSettingsSync("ui language changed");
    set((state) => ({
      preferences: { ...state.preferences, uiLanguage: lang },
    }));
  },

  setStoryLanguagePreference: (storyLanguagePreference) => {
    savePreferences({ storyLanguagePreference });
    queueSettingsSync("story language changed");
    set((state) => ({
      preferences: {
        ...state.preferences,
        storyLanguagePreference,
      },
    }));
  },

  setUserProfile: (profile) => {
    const next = {
      ...get().preferences.profile,
      ...profile,
      displayName:
        typeof profile.displayName === "string"
          ? profile.displayName.slice(0, 32)
          : get().preferences.profile.displayName,
    };
    savePreferences({ profile: next });
    queueSettingsSync("profile changed");
    set((state) => ({
      preferences: {
        ...state.preferences,
        profile: next,
      },
    }));
  },

  setFontSize: (fontSize) => {
    savePreferences({ fontSize });
    queueSettingsSync("font size changed");
    set((state) => ({
      preferences: { ...state.preferences, fontSize },
    }));
  },

  setNarrativeStylePreference: (narrativeStylePreference) => {
    savePreferences({ narrativeStylePreference });
    queueSettingsSync("narrative style changed");
    set((state) => ({
      preferences: {
        ...state.preferences,
        narrativeStylePreference,
      },
    }));
  },

  setPreferredDepth: (preferredDepth) => {
    savePreferences({ preferredDepth });
    queueSettingsSync("preferred depth changed");
    set((state) => ({
      preferences: { ...state.preferences, preferredDepth },
    }));
  },

  setTheme: (theme) => {
    savePreferences({ theme });
    queueSettingsSync("theme changed");
    set((state) => ({
      preferences: { ...state.preferences, theme },
    }));
    applyTheme(theme);
  },

  setDailyCuriosityAutoRefresh: (dailyCuriosityAutoRefresh) => {
    savePreferences({ dailyCuriosityAutoRefresh });
    queueSettingsSync("daily curiosity setting changed");
    set((state) => ({
      preferences: { ...state.preferences, dailyCuriosityAutoRefresh },
    }));
  },

  setSyncMode: (syncMode) => {
    persistSyncMode(syncMode);
    queueCloudSync("sync mode changed", {
      mode: syncMode === "cloud" ? "merge" : "upload",
      immediate: syncMode === "cloud",
    });
    set((state) => ({
      preferences: { ...state.preferences, syncMode },
    }));
  },

  setDeepExplorationPreferences: (deepExploration) => {
    const next = {
      ...get().preferences.deepExploration,
      ...deepExploration,
    };
    savePreferences({ deepExploration: next });
    queueSettingsSync("deep exploration settings changed");
    set((state) => ({
      preferences: {
        ...state.preferences,
        deepExploration: next,
      },
    }));
  },

  setReaderSettings: (readerSettings) => {
    const next = {
      ...get().preferences.readerSettings,
      ...readerSettings,
    };
    savePreferences({ readerSettings: next });
    queueSettingsSync("reader settings changed");
    set((state) => ({
      preferences: {
        ...state.preferences,
        readerSettings: next,
      },
    }));
  },

  saveLLMConfigAction: async (config) => {
    await saveLLMConfig(config);
    queueSettingsSync("api profile changed");
    const [llmConfig, apiProfiles] = await Promise.all([
      getLLMConfig(),
      getApiProfiles(),
    ]);
    set({ llmConfig, apiProfiles });
  },

  upsertApiProfileAction: async (profile) => {
    const apiProfiles = await upsertApiProfile(profile);
    queueSettingsSync("api profile changed");
    const activeProfile =
      apiProfiles.find((candidate) => candidate.isActive) ?? null;

    set({
      apiProfiles,
      llmConfig: activeProfile
        ? {
            provider: activeProfile.provider,
            apiKey: activeProfile.apiKey,
            endpoint: activeProfile.endpoint,
            model: activeProfile.model,
            maxTokens: activeProfile.maxTokens,
          }
        : null,
    });
  },

  activateApiProfileAction: async (profileId) => {
    const apiProfiles = await activateApiProfile(profileId);
    queueSettingsSync("api profile activated");
    const activeProfile =
      apiProfiles.find((candidate) => candidate.isActive) ?? null;

    set({
      apiProfiles,
      llmConfig: activeProfile
        ? {
            provider: activeProfile.provider,
            apiKey: activeProfile.apiKey,
            endpoint: activeProfile.endpoint,
            model: activeProfile.model,
            maxTokens: activeProfile.maxTokens,
          }
        : null,
    });
  },

  deleteApiProfileAction: async (profileId) => {
    const apiProfiles = await deleteApiProfile(profileId);
    queueSettingsSync("api profile deleted");
    const activeProfile =
      apiProfiles.find((candidate) => candidate.isActive) ?? null;

    set({
      apiProfiles,
      llmConfig: activeProfile
        ? {
            provider: activeProfile.provider,
            apiKey: activeProfile.apiKey,
            endpoint: activeProfile.endpoint,
            model: activeProfile.model,
            maxTokens: activeProfile.maxTokens,
          }
        : null,
    });
  },

  testApiProfileAction: async (profile) => {
    const result = await testLLMConnection(profile);
    const existingProfile = get().apiProfiles.find(
      (candidate) => candidate.id === profile.id
    );

    if (existingProfile?.id) {
      await get().upsertApiProfileAction({
        ...existingProfile,
        ...profile,
        id: existingProfile.id,
        lastTestedAt: new Date().toISOString(),
        lastTestStatus: result.success ? "success" : "failed",
      });
    } else {
      queueSettingsSync("api profile tested");
    }

    return result;
  },

  upsertNarrativeStylePresetAction: (preset) => {
    const narrativeStylePresets = upsertNarrativeStylePreset(preset);
    queueSettingsSync("custom narrative style changed");
    set({ narrativeStylePresets });
  },

  deleteNarrativeStylePresetAction: (presetId) => {
    const narrativeStylePresets = deleteNarrativeStylePreset(presetId);
    queueSettingsSync("custom narrative style deleted");
    set({
      narrativeStylePresets,
      preferences:
        get().preferences.narrativeStylePreference === presetId
          ? {
              ...get().preferences,
              narrativeStylePreference: undefined,
            }
          : get().preferences,
    });
    if (get().preferences.narrativeStylePreference === presetId) {
      savePreferences({ narrativeStylePreference: undefined });
      queueSettingsSync("narrative style changed");
    }
  },

  incrementStoriesRead: () => {
    const current = get().preferences;
    const updated = { totalStoriesRead: current.totalStoriesRead + 1 };
    savePreferences(updated);
    queueSettingsSync("reading stats changed");
    set((state) => ({
      preferences: { ...state.preferences, ...updated },
    }));
  },

  addTimeSpent: (seconds) => {
    const current = get().preferences;
    const updated = { totalTimeSpent: current.totalTimeSpent + seconds };
    savePreferences(updated);
    queueSettingsSync("reading time changed");
    set((state) => ({
      preferences: { ...state.preferences, ...updated },
    }));
  },

  t: (key) => t(key, get().preferences.uiLanguage),
}));
