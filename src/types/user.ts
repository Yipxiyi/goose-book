import type {
  Language,
  LLMProvider,
  NarrativeStyle,
  ReaderSettings,
  StoryLanguageCode,
  StoryLanguagePreference,
} from "./story";

export type Theme = "light" | "dark" | "system";
export type StorageMode = "indexeddb" | "localstorage" | "memory";
export type SyncMode = "local" | "cloud";
export type ApiTestStatus = "success" | "failed";
export type SyncStatus =
  | "unconfigured"
  | "ready"
  | "authenticating"
  | "authenticated"
  | "syncing"
  | "error";

export interface DeepExplorationPreferences {
  lowCostMode: boolean;
  autoContinue: boolean;
  maxTokensPerRequest: number;
  dailyTokenWarning: number;
}

export interface UserProfile {
  displayName: string;
  avatarDataUrl?: string;
}

export interface UserPreferences {
  id: string;
  uiLanguage: Language;
  syncMode: SyncMode;
  profile: UserProfile;
  storyLanguagePreference: StoryLanguagePreference;
  preferredDepth: number;
  favoriteTopics: string[];
  avoidedTopics: string[];
  narrativeStylePreference?: NarrativeStyle;
  fontSize: number;
  theme: Theme;
  totalStoriesRead: number;
  totalTimeSpent: number;
  dailyCuriosityAutoRefresh: boolean;
  deepExploration: DeepExplorationPreferences;
  readerSettings: ReaderSettings;
}

export interface LLMConfig {
  provider: LLMProvider;
  apiKey: string;
  endpoint: string;
  model: string;
  maxTokens: number;
}

export interface ApiProfile extends LLMConfig {
  id: string;
  name: string;
  isActive: boolean;
  lastTestedAt?: string;
  lastTestStatus?: ApiTestStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SyncedApiProfileMetadata
  extends Omit<ApiProfile, "apiKey"> {
  apiKeyConfigured: boolean;
}

export interface SyncProviderConfig {
  projectUrl: string;
  publishableKey: string;
  tableName: string;
}

export interface SyncRuntimeSnapshot {
  status: SyncStatus;
  userEmail?: string;
  lastSyncedAt?: string;
  lastError?: string;
}

export const LLM_PROVIDER_DEFAULTS: Record<
  LLMConfig["provider"],
  { endpoint: string; model: string }
> = {
  openai: {
    endpoint: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  claude: {
    endpoint: "https://api.anthropic.com/v1",
    model: "claude-sonnet-4-20250514",
  },
  custom: {
    endpoint: "",
    model: "",
  },
};

export interface ReadingHistoryEntry {
  storyId: string;
  topic: string;
  title: string;
  language: StoryLanguageCode;
  currentLayer: number;
  readProgress: number;
  visitedAt: string;
  estimatedReadTime: number;
  narrativeStyle: NarrativeStyle;
}

export interface VersionInfoSnapshot {
  appVersion: string;
  environment: string;
  storageMode: StorageMode;
  apiStatus: "unconfigured" | "configured" | "available" | "failed";
  activeProvider?: LLMProvider;
  activeModel?: string;
  lastTestedAt?: string;
}
