export type Language = "zh" | "en";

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
  language: Language;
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
  language: Language;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  model: string;
  estimatedCost: number;
  timestamp: string;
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
  language: Language;
  narrativeStyle?: NarrativeStyle;
  preferredLayer?: number;
}
