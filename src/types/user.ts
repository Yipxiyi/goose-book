import type { Language, NarrativeStyle } from "./story";

export type Theme = "light" | "dark" | "system";

export interface UserPreferences {
  id: string;
  uiLanguage: Language;
  storyLanguage: Language;
  preferredDepth: number;
  favoriteTopics: string[];
  avoidedTopics: string[];
  narrativeStylePreference?: NarrativeStyle;
  fontSize: number;
  theme: Theme;
  totalStoriesRead: number;
  totalTimeSpent: number;
}

export interface LLMConfig {
  provider: "openai" | "claude" | "custom";
  apiKey: string;
  endpoint: string;
  model: string;
  maxTokens: number;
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
  language: Language;
  currentLayer: number;
  readProgress: number;
  visitedAt: string;
  estimatedReadTime: number;
  narrativeStyle: NarrativeStyle;
}
