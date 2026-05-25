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

export type SystemNarrativeStyle =
  | "story"
  | "detective"
  | "timeTravel"
  | "conversation"
  | "experiment"
  | "poetic"
  | "dictionary"
  | "casual";

export type NarrativeStyle = SystemNarrativeStyle | `custom:${string}`;
export type NarrativeStyleSource = "system" | "custom" | "imported";
export type StorySourceType = "manual" | "link" | "daily" | "curiosity-link";
export type StoryFeedbackKind =
  | "upvote"
  | "downvote"
  | "too-shallow"
  | "too-deep"
  | "not-interesting"
  | "fact-questionable"
  | "style-mismatch";

export type LayerCode = "Egg" | "Gosling" | "Goose" | "Gaggle" | "V-Formation";
export type DeepGenerationMode =
  | "story"
  | "layer"
  | "deep-outline"
  | "deep-chapter"
  | "deep-branch"
  | "complexity-assessment"
  | "daily-curiosity"
  | "import-summary";
export type DeepExplorationMode = "gaggle" | "v-formation";
export type DeepExplorationStatus = "idle" | "ready" | "complete";
export type StoryCoverPattern =
  | "waves"
  | "grid"
  | "orb"
  | "feather"
  | "stars"
  | "rings";
export type StoryCoverIcon =
  | "airplane"
  | "anchor"
  | "atom"
  | "bicycle"
  | "binoculars"
  | "boat"
  | "book"
  | "brain"
  | "building"
  | "calendar"
  | "camera"
  | "car"
  | "chart"
  | "circuit"
  | "cloud"
  | "compass"
  | "cooking"
  | "currency"
  | "egg"
  | "film"
  | "fire"
  | "flask"
  | "flower"
  | "game"
  | "gear"
  | "globe"
  | "goose"
  | "graduation"
  | "hammer"
  | "heart"
  | "hourglass"
  | "house"
  | "leaf"
  | "lightning"
  | "magic"
  | "map"
  | "microphone"
  | "moon"
  | "mountains"
  | "music"
  | "paint"
  | "path"
  | "planet"
  | "plant"
  | "puzzle"
  | "robot"
  | "rocket"
  | "sailboat"
  | "scales"
  | "shield"
  | "sparkle"
  | "star"
  | "student"
  | "sun"
  | "train"
  | "tree"
  | "users"
  | "video"
  | "wave"
  | "wrench";
export type StoryCoverTitleLayout = "center" | "bottom" | "spine";
export type StoryCoverEdition =
  | "vintage"
  | "penguin"
  | "sci-fi"
  | "eastern"
  | "playful";
export type ReadingFont =
  | "noto-serif"
  | "noto-sans"
  | "custom";
export type ReadingLineHeight = 1.4 | 1.6 | 1.8 | 2;
export type ReadingLetterSpacing = "normal" | "0.02em" | "0.04em" | "0.06em";
export type ReadingTextAlign = "left" | "center" | "right" | "justify";
export type WritingGenre =
  | "novel"
  | "memoir"
  | "essay"
  | "biography"
  | "travel-journal"
  | "philosophy-notebook"
  | "children-story"
  | "literary-fiction";
export type WritingPipelineStage =
  | "theme-understanding"
  | "narrative-planning"
  | "story-structure"
  | "character-building"
  | "chapter-outline"
  | "draft-writing"
  | "rewrite-pass"
  | "humanization-pass"
  | "continuity-pass";
export type BookChapterDraftStatus = "outline" | "draft" | "revising" | "complete";
export type BookVisibility = "private" | "unlisted" | "public";
export type GitHubPermissionMode = "github-app" | "oauth";
export type GitHubConnectionStatus =
  | "ready"
  | "missing-permission"
  | "expired"
  | "error";
export type GitHubPublicationStatus =
  | "published"
  | "draft"
  | "failed"
  | "revoked";
export type PublicationLicense =
  | "all-rights-reserved"
  | "cc-by-4.0"
  | "cc-by-nc-4.0"
  | "cc0"
  | "mit";
export type PublicationSafetyWarningKind =
  | "api-key"
  | "email"
  | "phone"
  | "private-marker"
  | "empty-field"
  | "license"
  | "visibility";
export type RemixPermission =
  | "no-remix"
  | "remix-allowed"
  | "attribution-required"
  | "shared-universe-allowed";
export type RemixType =
  | "alternate-ending"
  | "perspective-shift"
  | "shared-universe"
  | "prose-rewrite"
  | "translation-remix";
export type SharedUniverseContributionMode = "closed" | "guided" | "open";

export interface RemixLineageItem {
  shareId: string;
  title: string;
  authorId?: string;
  authorName: string;
  sourceUrl: string;
  remixType?: RemixType;
  forkedAt: string;
}

export interface RemixAttribution {
  originalAuthor: string;
  sourceBookTitle: string;
  sourceShareId: string;
  sourceRegistryEntryId?: string;
  sourceUrl: string;
  forkedAt: string;
  remixType: RemixType;
  lineage: RemixLineageItem[];
}

export interface SharedUniverseMetadata {
  enabled: boolean;
  loreSummary: string;
  worldConstraints: string;
  contributionMode: SharedUniverseContributionMode;
}

export interface OpenPublishingGovernance {
  reportCount: number;
  manualReviewState: "none" | "queued" | "reviewed" | "suppressed";
  copyrightDispute?: {
    status: "none" | "open" | "resolved";
    updatedAt?: string;
  };
}

export interface GitHubConnection {
  provider: "github";
  githubUserId: string;
  login: string;
  avatarUrl?: string;
  htmlUrl: string;
  connectedAt: string;
  updatedAt: string;
  permissionMode: GitHubPermissionMode;
  grantedScopes?: string[];
  installationId?: number;
  selectedRepositoryIds?: number[];
  status: GitHubConnectionStatus;
  lastError?: string;
}

export interface GitHubPublicationRecord {
  id: string;
  localStoryId?: string;
  localBookProjectId?: string;
  shareId: string;
  title: string;
  visibility: BookVisibility;
  githubOwner: string;
  githubRepo: string;
  githubBranch: string;
  repoUrl: string;
  rawManifestUrl: string;
  rawBookUrl: string;
  commitSha?: string;
  publishedAt: string;
  updatedAt: string;
  status: GitHubPublicationStatus;
  lastError?: string;
  cover?: PublicationCoverMetadata;
  comments?: GooseHubCommentsConfig;
  ratings?: GooseHubRatingsConfig;
  ratingSummary?: GooseHubRatingSummary;
}

export interface PublicationAuthor {
  displayName: string;
  githubLogin?: string;
  githubUrl?: string;
  avatarUrl?: string;
}

export interface PublicationPackageFile {
  path: string;
  content: string;
  contentType: string;
  encoding?: "utf8" | "base64";
}

export type PublishedCoverMode = "procedural" | "uploaded" | "external";

export interface PublicationCoverMetadata {
  mode: PublishedCoverMode;
  coverUrl: string;
  originalAssetPath?: string;
  width: number;
  height: number;
  aspectRatio: "2:3" | "5:3" | string;
  updatedAt: string;
}

export interface PublicationCoverInput {
  mode: Exclude<PublishedCoverMode, "external">;
  assetPath?: string;
  originalAssetPath?: string;
  content?: string;
  width?: number;
  height?: number;
  contentType?: string;
}

export interface GooseHubCommentsConfig {
  enabled: boolean;
  provider: "github-discussions";
  repoOwner: string;
  repoName: string;
  discussionId: string;
  discussionNumber: number;
  discussionUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface GooseHubComment {
  id: string;
  authorLogin: string;
  authorName?: string;
  authorAvatarUrl?: string;
  bodyHtml: string;
  bodyText: string;
  createdAt: string;
  updatedAt?: string;
  url: string;
  viewerCanDelete: boolean;
  viewerCanUpdate: boolean;
  isDeleted?: boolean;
}

export interface GooseHubRatingsConfig {
  enabled: boolean;
  provider: "github-discussions";
  repoOwner: string;
  repoName: string;
  discussionId: string;
  discussionNumber: number;
  discussionUrl: string;
  ratingScale: 5;
  createdAt: string;
  updatedAt: string;
}

export type GooseHubRatingValue = 1 | 2 | 3 | 4 | 5;

export interface GooseHubRating {
  id: string;
  shareId: string;
  commentId: string;
  authorLogin: string;
  rating: GooseHubRatingValue;
  createdAt: string;
  updatedAt?: string;
  url: string;
  viewerCanDelete: boolean;
  viewerCanUpdate: boolean;
}

export interface GooseHubRatingSummary {
  shareId: string;
  average: number;
  count: number;
  distribution: Record<GooseHubRatingValue, number>;
  viewerRating?: GooseHubRating;
  updatedAt: string;
}

export interface PublicationManifest {
  schemaVersion: "goose-book-publication-v1";
  shareId: string;
  title: string;
  subtitle?: string;
  summary: string;
  language: string;
  genre: string;
  visibility: BookVisibility;
  readingTime: number;
  publishedAt: string;
  updatedAt: string;
  source: {
    type: "goose-book";
    appVersion: string;
  };
  author: {
    displayName: string;
    githubLogin?: string;
    githubUrl?: string;
  };
  cover: {
    path: string;
    algorithm: "procedural-v1";
    mode?: PublishedCoverMode;
    fallbackPath?: string;
    width?: number;
    height?: number;
  };
  files: {
    markdown: string;
    html?: string;
    chaptersDir?: string;
  };
  remix: {
    permission: RemixPermission;
    attribution: RemixAttribution | null;
  };
  license: PublicationLicense;
}

export interface PublicationMetadata {
  shareId: string;
  title: string;
  description: string;
  tags: string[];
  genres: string[];
  language: string;
  readingTime: number;
  coverUrl: string;
  cover?: PublicationCoverMetadata;
  comments?: GooseHubCommentsConfig;
  ratings?: GooseHubRatingsConfig;
  bundleUrl: string;
  rawManifestUrl: string;
  publishedAt: string;
  updatedAt: string;
}

export interface PublicationPackage {
  shareId: string;
  repoName: string;
  branch: string;
  manifest: PublicationManifest;
  metadata: PublicationMetadata;
  files: PublicationPackageFile[];
  warnings: PublicationSafetyWarning[];
}

export interface PublicationSafetyWarning {
  kind: PublicationSafetyWarningKind;
  message: string;
  field?: string;
  excerpt?: string;
}

export interface PublishToGitHubInput {
  story?: Story;
  bookProject?: BookProject;
  package: PublicationPackage;
  visibility: BookVisibility;
  repoName: string;
  repoDescription: string;
  owner?: string;
  branch?: string;
  useExistingRepo?: boolean;
  targetDirectory?: string;
  license?: PublicationLicense;
  cover?: PublicationCoverInput;
  comments?: GooseHubCommentsConfig;
  ratings?: GooseHubRatingsConfig;
  commentsEnabled?: boolean;
  ratingsEnabled?: boolean;
}

export interface PublishToGitHubResult {
  shareId: string;
  repoUrl: string;
  rawManifestUrl: string;
  rawBookUrl: string;
  commitSha?: string;
  publishedAt: string;
  githubOwner: string;
  githubRepo: string;
  githubBranch: string;
  cover?: PublicationCoverMetadata;
  comments?: GooseHubCommentsConfig;
  ratings?: GooseHubRatingsConfig;
}

export interface StoryCover {
  algorithm: "procedural-v1";
  seed: string;
  palette: string[];
  pattern: StoryCoverPattern;
  icon: StoryCoverIcon;
  titleLayout: StoryCoverTitleLayout;
  edition?: StoryCoverEdition;
  collection?: string;
  visualTheme?: string;
  createdAt: string;
}

export interface StoryShelf {
  id: string;
  title: string;
  description?: string;
  storyIds: string[];
  generatedBy: "system" | "user";
  visualTheme?: string;
  updatedAt: string;
}

export type StoryGraphNodeType =
  | "story"
  | "topic"
  | "person"
  | "concept"
  | "event";

export interface StoryGraphNode {
  id: string;
  label: string;
  type: StoryGraphNodeType;
  storyId?: string;
  topic?: string;
  active?: boolean;
}

export interface StoryGraphEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  active?: boolean;
}

export interface StoryGraphCacheEntry {
  id: string;
  rootStoryId?: string;
  nodes: StoryGraphNode[];
  edges: StoryGraphEdge[];
  updatedAt: string;
}

export interface DailyDriftState {
  id: string;
  date: string;
  dailyCuriosityId: string;
  selectedTopicId: string;
  openedTopicIds: string[];
  updatedAt: string;
}

export interface StoryChapter {
  id: string;
  title: string;
  order: number;
  layerLevel: number;
  anchor: string;
  content?: string;
  summary?: string;
  estimatedReadTime?: number;
}

export interface StoryBookmark {
  id: string;
  storyId: string;
  chapterId?: string;
  layerLevel: number;
  anchor?: string;
  note?: string;
  createdAt: string;
}

export interface StoryReadingProgress {
  storyId: string;
  layerLevel: number;
  chapterId?: string;
  progress: number;
  scrollTop?: number;
  pageIndex?: number;
  updatedAt: string;
}

export interface ReaderSettings {
  font: ReadingFont;
  customFontFamily?: string;
  lineHeight: ReadingLineHeight;
  letterSpacing: ReadingLetterSpacing;
  textAlign: ReadingTextAlign;
}

export interface WorkspaceGenerationSettings {
  genre: WritingGenre;
  narrativeStyle?: NarrativeStyle;
  tone: string;
  pacing: "quiet" | "balanced" | "page-turner" | "lyrical";
  creativity: number;
  dialogueDensity: number;
  characterDensity: number;
}

export interface StoryBibleCharacter {
  id: string;
  name: string;
  role: string;
  notes: string;
}

export interface StoryBible {
  premise: string;
  structure: string;
  characters: StoryBibleCharacter[];
  worldNotes: string;
  narrativeRules: string;
  timeline: string;
}

export interface WriterMemory {
  voiceNotes: string;
  continuityNotes: string;
  stylePreferences: string;
  updatedAt: string;
}

export type WorkspaceOutlineNodeType = "part" | "chapter" | "scene";

export interface WorkspaceOutlineNode {
  id: string;
  type: WorkspaceOutlineNodeType;
  title: string;
  summary: string;
  order: number;
  parentId?: string;
  chapterId?: string;
  updatedAt: string;
}

export interface BookChapterDraft {
  id: string;
  title: string;
  order: number;
  status: BookChapterDraftStatus;
  stage: WritingPipelineStage;
  summary: string;
  content: string;
  notes?: string[];
  reviewReportIds?: string[];
  updatedAt: string;
}

export interface WorkspaceCharacterProfile {
  id: string;
  name: string;
  role: string;
  age?: string;
  appearance: string;
  occupation: string;
  fears: string;
  desires: string;
  motivations: string;
  flaws: string;
  speechStyle: string;
  relationships: string;
  arc: string;
  secrets: string;
  development: string;
  updatedAt: string;
}

export type WorkspaceLoreEntryType =
  | "world-rule"
  | "timeline"
  | "location"
  | "faction"
  | "theme"
  | "constraint";

export interface WorkspaceLoreEntry {
  id: string;
  type: WorkspaceLoreEntryType;
  title: string;
  body: string;
  updatedAt: string;
}

export type WorkspaceStoryGraphNodeType =
  | "character"
  | "location"
  | "organization"
  | "event"
  | "theme";

export interface WorkspaceStoryGraphNode {
  id: string;
  type: WorkspaceStoryGraphNodeType;
  label: string;
  notes: string;
}

export interface WorkspaceStoryGraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  label: string;
}

export interface WorkspaceStoryGraph {
  nodes: WorkspaceStoryGraphNode[];
  edges: WorkspaceStoryGraphEdge[];
  updatedAt: string;
}

export type WorkspaceSkillCategory =
  | "structure"
  | "writing"
  | "character"
  | "editing";

export type BookProjectStatus =
  | "planning"
  | "drafting"
  | "reviewing"
  | "publishing"
  | "completed";

export type WorkspaceReferenceAssetKind =
  | "markdown"
  | "note"
  | "draft-fragment"
  | "generated-story"
  | "link";

export type WorkspaceQualityPassType =
  | "structure"
  | "continuity"
  | "style"
  | "fact"
  | "proofreading"
  | "publishing";

export type WorkspaceReviewIssueStatus = "open" | "applied" | "ignored";

export type WorkspaceWorkflowPhase = "plan" | "write" | "review" | "publish";

export type WorkspaceWorkflowStepId =
  | "idea-positioning"
  | "research"
  | "structure-planning"
  | "outline"
  | "assets"
  | "drafting"
  | "chapter-workflow"
  | "structural-review"
  | "style-review"
  | "fact-review"
  | "proofreading"
  | "publishing-package"
  | "export"
  | "goosehub-publish";

export type WorkspaceWorkflowActionId =
  | "infer-positioning"
  | "refine-idea"
  | "generate-structure"
  | "rebalance-pacing"
  | "generate-outline"
  | "suggest-assets"
  | "draft-chapter"
  | "continue-writing"
  | "rewrite-chapter"
  | "humanize-prose"
  | "run-structural-review"
  | "run-style-review"
  | "run-fact-review"
  | "run-proofreading"
  | "generate-publishing-package"
  | "export-book"
  | "publish-goosehub";

export interface WorkspaceWorkflowSuggestion {
  id: string;
  stepId: WorkspaceWorkflowStepId;
  title: string;
  body: string;
  actionId?: WorkspaceWorkflowActionId;
  createdAt: string;
}

export interface WorkspaceWorkflowRunResult {
  id: string;
  actionId: WorkspaceWorkflowActionId;
  title: string;
  summary: string;
  createdAt: string;
}

export interface WorkspaceWorkflowState {
  currentPhase: WorkspaceWorkflowPhase;
  currentStepId: WorkspaceWorkflowStepId;
  completedStepIds: WorkspaceWorkflowStepId[];
  dismissedStepIds: WorkspaceWorkflowStepId[];
  suggestions: WorkspaceWorkflowSuggestion[];
  lastRun?: WorkspaceWorkflowRunResult;
  updatedAt: string;
}

export interface WorkspaceStyleGuide {
  tone: string;
  avoid: string;
  prefer: string;
  notes: string;
  updatedAt: string;
}

export interface WorkspaceReferenceAsset {
  id: string;
  kind: WorkspaceReferenceAssetKind;
  title: string;
  body: string;
  sourceUrl?: string;
  updatedAt: string;
}

export interface WorkspaceReviewIssue {
  id: string;
  severity: "low" | "medium" | "high";
  chapterId?: string;
  issue: string;
  suggestion: string;
  status: WorkspaceReviewIssueStatus;
}

export interface WorkspaceReviewReport {
  id: string;
  projectId?: string;
  type: WorkspaceQualityPassType;
  title: string;
  summary: string;
  issues: WorkspaceReviewIssue[];
  status: "open" | "resolved" | "ignored";
  createdAt: string;
  updatedAt: string;
}

export interface WorkspacePublishingMetadata {
  subtitleSuggestion?: string;
  description: string;
  introduction: string;
  authorNote?: string;
  metadataNotes?: string;
  backCoverText: string;
  acknowledgements: string;
  exportFormat: "markdown" | "epub" | "pdf";
  updatedAt: string;
}

export interface WorkspaceSkillPreset {
  id: string;
  category: WorkspaceSkillCategory;
  label: {
    zh: string;
    en: string;
  };
  description: {
    zh: string;
    en: string;
  };
}

export interface WorkspaceSnapshotPayload {
  title: string;
  subtitle?: string;
  topic: string;
  genre: WritingGenre;
  status: BookProjectStatus;
  targetReader?: string;
  writingGoal?: string;
  chapters: BookChapterDraft[];
  outline: WorkspaceOutlineNode[];
  characters: WorkspaceCharacterProfile[];
  lore: WorkspaceLoreEntry[];
  storyBible: StoryBible;
  writerMemory: WriterMemory;
  styleGuide: WorkspaceStyleGuide;
  references: WorkspaceReferenceAsset[];
  reviewReports: WorkspaceReviewReport[];
  publishingMetadata: WorkspacePublishingMetadata;
  workflowState: WorkspaceWorkflowState;
  storyGraph: WorkspaceStoryGraph;
  generationSettings: WorkspaceGenerationSettings;
  activeChapterId?: string;
}

export interface WorkspaceVersionSnapshot {
  id: string;
  label: string;
  createdAt: string;
  payload: WorkspaceSnapshotPayload;
}

export interface BookProject {
  id: string;
  title: string;
  subtitle?: string;
  topic: string;
  language: StoryLanguageCode;
  sourceStoryId?: string;
  cover?: StoryCover;
  genre: WritingGenre;
  status: BookProjectStatus;
  targetReader?: string;
  writingGoal?: string;
  chapters: BookChapterDraft[];
  outline: WorkspaceOutlineNode[];
  characters: WorkspaceCharacterProfile[];
  lore: WorkspaceLoreEntry[];
  storyBible: StoryBible;
  writerMemory: WriterMemory;
  styleGuide: WorkspaceStyleGuide;
  references: WorkspaceReferenceAsset[];
  reviewReports: WorkspaceReviewReport[];
  publishingMetadata: WorkspacePublishingMetadata;
  workflowState: WorkspaceWorkflowState;
  storyGraph: WorkspaceStoryGraph;
  skillDock: WorkspaceSkillPreset[];
  versionHistory: WorkspaceVersionSnapshot[];
  remixAttribution?: RemixAttribution;
  remixPermission?: RemixPermission;
  sharedUniverse?: SharedUniverseMetadata;
  generationSettings: WorkspaceGenerationSettings;
  activeChapterId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicAuthorProfile {
  id: string;
  displayName: string;
  avatarDataUrl?: string;
  bio: string;
  themes: string[];
}

export interface PublicShareChapter {
  id: string;
  title: string;
  order: number;
  content: string;
  estimatedReadTime: number;
}

export interface PublicShareRecord {
  id: string;
  storyId: string;
  title: string;
  subtitle?: string;
  summary: string;
  sharedLayer: number;
  content: string;
  chapters: PublicShareChapter[];
  narrativeStyle: string;
  genre: WritingGenre | "knowledge-story";
  language: StoryLanguageCode;
  readingTime: number;
  visibility: BookVisibility;
  author: PublicAuthorProfile;
  cover?: StoryCover;
  publicationCover?: PublicationCoverMetadata;
  comments?: GooseHubCommentsConfig;
  ratings?: GooseHubRatingsConfig;
  ratingSummary?: GooseHubRatingSummary;
  remixPermission: RemixPermission;
  remixAttribution?: RemixAttribution;
  sharedUniverse?: SharedUniverseMetadata;
  governance: OpenPublishingGovernance;
  sourceUrl?: string;
  sourceTitle?: string;
  sourceSite?: string;
  generatedAt: string;
  publishedAt: string;
  createdAt: string;
  revokeTokenHash?: string;
  revokedAt?: string;
}

export interface GooseHubRegistryEntry {
  id: string;
  shareId: string;
  title: string;
  subtitle?: string;
  description: string;
  cover?: StoryCover;
  coverUrl: string;
  publicationCover?: PublicationCoverMetadata;
  comments?: GooseHubCommentsConfig;
  ratings?: GooseHubRatingsConfig;
  ratingSummary?: GooseHubRatingSummary;
  author: PublicAuthorProfile;
  bundleUrl: string;
  shareUrl: string;
  tags: string[];
  genres: string[];
  version: string;
  language: StoryLanguageCode;
  compatibilityVersion: string;
  readingTime: number;
  narrativeStyle: string;
  remixPermission: RemixPermission;
  remixLineage: RemixLineageItem[];
  sharedUniverse?: SharedUniverseMetadata;
  sourceHost: "goose-book" | "external";
  publishedAt: string;
  updatedAt: string;
}

export type GooseHubAnalyticsEvent =
  | "read"
  | "complete"
  | "save"
  | "share";

export interface GooseHubEntryStats {
  shareId: string;
  reads: number;
  completions: number;
  saves: number;
  shares: number;
  updatedAt: string;
}

export interface GooseHubRankedEntry {
  entry: GooseHubRegistryEntry;
  stats: GooseHubEntryStats;
  score: number;
  completionRate: number;
}

export interface GooseHubEditorialSection {
  id: string;
  title: string;
  description: string;
  entries: GooseHubRankedEntry[];
}

export interface GooseHubDiscovery {
  trending: GooseHubRankedEntry[];
  newest: GooseHubRankedEntry[];
  editorial: GooseHubEditorialSection[];
  genres: Array<{ label: string; count: number }>;
  themes: Array<{ label: string; count: number }>;
}

export interface DeepExplorationEstimate {
  outlineTokens: number;
  nextStepTokens: number;
  projectedTotalTokens: number;
  dailyWarningThreshold: number;
}

export interface GaggleChapter {
  id: string;
  title: string;
  goal: string;
  order: number;
  status: "pending" | "complete";
  content?: string;
  generatedAt?: string;
}

export interface GaggleDeepExploration {
  mode: "gaggle";
  status: DeepExplorationStatus;
  outlineTitle: string;
  outlineSummary: string;
  chapters: GaggleChapter[];
  currentChapterId?: string;
  autoContinue: boolean;
  paused: boolean;
  estimate: DeepExplorationEstimate;
  updatedAt: string;
}

export interface VFormationBranch {
  id: string;
  parentId?: string;
  title: string;
  question: string;
  whyItMatters: string;
  depth: number;
  status: "map" | "complete";
  content?: string;
  childBranchIds: string[];
  generatedAt?: string;
}

export interface VFormationDeepExploration {
  mode: "v-formation";
  status: DeepExplorationStatus;
  mapTitle: string;
  mapSummary: string;
  branches: VFormationBranch[];
  activePath: string[];
  visitedBranchIds: string[];
  paused: boolean;
  estimate: DeepExplorationEstimate;
  updatedAt: string;
}

export type DeepExplorationData =
  | GaggleDeepExploration
  | VFormationDeepExploration;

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
  narrativeStyleName?: string;
  narrativeStylePromptInstruction?: string;
  narrativeStyleExamples?: string[];
  estimatedReadTime: number;
  tags: string[];
  curiosityLinks: CuriosityLink[];
  isFavorited: boolean;
  readProgress: number;
  lastReadAt?: string;
  sourceReferences: string[];
  sourceType?: StorySourceType;
  sourceUrl?: string;
  sourceTitle?: string;
  sourceSite?: string;
  parentStoryId?: string;
  suggestedLayer: number;
  feedback: StoryFeedback[];
  tokenUsage?: TokenUsage;
  cover?: StoryCover;
  remixAttribution?: RemixAttribution;
  remixPermission?: RemixPermission;
  sharedUniverse?: SharedUniverseMetadata;
  shelfIds?: string[];
  graphNodeId?: string;
  chapters?: StoryChapter[];
  bookmarks?: StoryBookmark[];
  readingProgressByLayer?: Record<string, StoryReadingProgress>;
  readerSettings?: ReaderSettings;
  updatedAt?: string;
}

export interface StoryLayer {
  id: string;
  level: number;
  codeName: LayerCode;
  title: string;
  content: string;
  readTime: number;
  keyTakeaway?: string;
  deepExploration?: DeepExplorationData;
}

export interface CuriosityLink {
  id: string;
  fromStoryId: string;
  toTopic: string;
  linkText: string;
  relationType: string;
  toStoryId?: string;
}

export interface StoryFeedback {
  id: string;
  kind: StoryFeedbackKind;
  createdAt: string;
}

export interface NarrativeStylePreset {
  id: NarrativeStyle;
  name: string;
  description: string;
  promptInstruction: string;
  examples?: string[];
  source: NarrativeStyleSource;
  createdAt: string;
  updatedAt: string;
}

export interface DailyCuriosity {
  id: string;
  date: string;
  language: StoryLanguageCode;
  primaryTopicId: string;
  topics: DailyCuriosityTopic[];
  seenTopicIds: string[];
  generatedAt: string;
}

export interface DailyCuriosityTopic {
  id: string;
  topic: string;
  tags: string[];
  difficulty: 1 | 2 | 3 | 4 | 5;
  source: "curated" | "history" | "favorite" | "submission";
  language: StoryLanguageCode;
}

export interface CuriosityJournalEntry {
  id: string;
  storyId: string;
  topic: string;
  title: string;
  summary: string;
  tags: string[];
  layer: LayerCode;
  narrativeStyle: string;
  sourceType: StorySourceType;
  parentStoryId?: string;
  createdAt: string;
  lastReadAt: string;
}

export interface TopicSubmission {
  id: string;
  topic: string;
  language: StoryLanguageCode;
  tags: string[];
  createdAt: string;
  status: "candidate";
}

export interface InterestProfileSnapshot {
  topTags: Array<{ label: string; count: number }>;
  topLayers: Array<{ level: number; count: number }>;
  topNarrativeStyles: Array<{ style: string; count: number }>;
  topStoryLanguages: Array<{ language: StoryLanguageCode; count: number }>;
  recentInterestShift: string[];
}

export type KnowledgeNodeType = "topic" | "story" | "tag";
export type KnowledgeEdgeType =
  | "curiosity-link"
  | "same-tag"
  | "same-source"
  | "manual-related";
export type KnowledgeGraphViewMode =
  | "all"
  | "7d"
  | "30d"
  | "current-story"
  | "tag";

export interface KnowledgeNode {
  id: string;
  type: KnowledgeNodeType;
  label: string;
  weight: number;
  storyIds: string[];
  createdAt: string;
  updatedAt: string;
  summary?: string;
}

export interface KnowledgeEdge {
  id: string;
  source: string;
  target: string;
  type: KnowledgeEdgeType;
  weight: number;
  createdAt: string;
}

export interface KnowledgeGraphSnapshot {
  id: string;
  viewMode: KnowledgeGraphViewMode;
  createdAt: string;
  updatedAt: string;
  nodeCount: number;
  edgeCount: number;
  focusStoryId?: string;
  focusTag?: string;
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
}

export interface LearningPathStep {
  id: string;
  topic: string;
  note: string;
  tags: string[];
  storyId?: string;
  generated: boolean;
}

export interface LearningPath {
  id: string;
  goal: string;
  createdAt: string;
  updatedAt: string;
  steps: LearningPathStep[];
  sourceStoryIds: string[];
  sourceTags: string[];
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
  mode: DeepGenerationMode;
}

export interface TokenUsageSummary {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number;
}

export interface ExportConfig {
  format: "epub" | "kindle-epub" | "pdf" | "markdown";
  includeCuriosityLinks: boolean;
  includeMetadata: boolean;
  currentLayerOnly?: boolean;
  printFriendly?: boolean;
  collectionIds?: string[];
}

export interface StoryInput {
  topic: string;
  language: StoryLanguageCode;
  complexityLanguage?: UILanguage;
  narrativeStyle?: NarrativeStyle;
  customStyleName?: string;
  customStylePromptInstruction?: string;
  customStyleExamples?: string[];
  sourceMaterial?: string;
  sourceSite?: string;
  sourceTitle?: string;
  sourceUrl?: string;
  extraInstructions?: string;
  preferredLayer?: number;
  sourceType?: StorySourceType;
  parentStoryId?: string;
  seedTags?: string[];
}
