export type UILanguage = "zh" | "en";
export type Language = UILanguage;

export type StoryLanguageCode =
  | "zh-CN"
  | "zh-TW"
  | "en"
  | "ja"
  | "ko"
  | "es"
  | "fr"
  | "de"
  | "it"
  | "pt"
  | "id"
  | "th"
  | "vi"
  | "ar"
  | "ru";

export type StoryLanguagePreference = "follow-ui" | StoryLanguageCode;
export type LLMProvider = "openai" | "claude" | "custom";

export type NarrativeStyle =
  | "story"
  | "detective"
  | "timeTravel"
  | "conversation"
  | "experiment"
  | "poetic"
  | "dictionary"
  | "casual";

export type LayerCode = "Egg" | "Gosling" | "Goose" | "Gaggle" | "V-Formation";

export interface Story {
  id: string;
  createdAt: string;
  topic: string;
  title: string;
  subtitle?: string;
  language: StoryLanguageCode;
  layers: StoryLayer[];
  currentLayer: number;
  narrativeStyle: NarrativeStyle;
  estimatedReadTime: number;
  tags: string[];
  curiosityLinks: CuriosityLink[];
  isFavorited: boolean;
  readProgress: number;
  lastReadAt?: string;
  sourceReferences: string[];
  sourceUrl?: string;
  sourceTitle?: string;
  sourceSite?: string;
  suggestedLayer: number;
  tokenUsage?: TokenUsage;
}

export interface StoryLayer {
  id: string;
  level: number;
  codeName: LayerCode;
  title: string;
  content: string;
  readTime: number;
  keyTakeaway?: string;
}

export interface CuriosityLink {
  id: string;
  fromStoryId: string;
  toTopic: string;
  linkText: string;
  relationType: string;
  toStoryId?: string;
}

export interface DailyCuriosity {
  id: string;
  date: string;
  topic: string;
  storyId?: string;
  isRead: boolean;
  language: StoryLanguageCode;
}

export interface TokenUsage {
  provider: LLMProvider;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  model: string;
  estimatedCost: number;
  estimated: boolean;
  createdAt: string;
}

export interface TokenUsageRecord extends TokenUsage {
  id?: number;
  storyId?: string;
  layerLevel?: number;
  mode: "story" | "layer";
}

export interface TokenUsageSummary {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number;
}

export interface ExportConfig {
  format: "epub" | "pdf" | "markdown";
  includeCuriosityLinks: boolean;
  includeMetadata: boolean;
  collectionIds?: string[];
}

export interface StoryInput {
  topic: string;
  language: StoryLanguageCode;
  complexityLanguage?: UILanguage;
  narrativeStyle?: NarrativeStyle;
  preferredLayer?: number;
}
