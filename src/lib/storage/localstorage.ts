import { v4 as uuid } from "uuid";
import type {
  ApiProfile,
  DeepExplorationPreferences,
  Language,
  LLMConfig,
  NarrativeStyle,
  NarrativeStylePreset,
  ReaderSettings,
  SyncMode,
  SyncProviderConfig,
  SyncRuntimeSnapshot,
  StoryLanguagePreference,
  UserPreferences,
  UserProfile,
} from "@/types";

const KEYS = {
  PREFERENCES: "goose-book-preferences",
  API_PROFILES: "goose-book-api-profiles",
  DELETED_API_PROFILE_IDS: "goose-book-deleted-api-profile-ids",
  NARRATIVE_STYLE_PRESETS: "goose-book-narrative-style-presets",
  SUPABASE_SYNC_CONFIG: "goose-book-supabase-sync-config",
  SYNC_RUNTIME: "goose-book-sync-runtime",
  LEGACY_LLM_CONFIG: "goose-book-llm-config",
  ENCRYPTION_KEY: "goose-book-enc-key",
} as const;

const DEFAULT_DEEP_EXPLORATION_PREFERENCES: DeepExplorationPreferences = {
  lowCostMode: true,
  autoContinue: false,
  maxTokensPerRequest: 2200,
  dailyTokenWarning: 12000,
};

const DEFAULT_READER_SETTINGS: ReaderSettings = {
  font: "noto-serif",
  lineHeight: 1.6,
  letterSpacing: "normal",
  textAlign: "left",
};

const DEFAULT_USER_PROFILE: UserProfile = {
  displayName: "",
};

const DEFAULT_PREFERENCES: UserPreferences = {
  id: "default",
  uiLanguage: "zh",
  syncMode: "local",
  profile: DEFAULT_USER_PROFILE,
  storyLanguagePreference: "follow-ui",
  preferredDepth: 2,
  favoriteTopics: [],
  avoidedTopics: [],
  fontSize: 16,
  theme: "system",
  totalStoriesRead: 0,
  totalTimeSpent: 0,
  dailyCuriosityAutoRefresh: false,
  deepExploration: DEFAULT_DEEP_EXPLORATION_PREFERENCES,
  readerSettings: DEFAULT_READER_SETTINGS,
};

const DEFAULT_SYNC_RUNTIME: SyncRuntimeSnapshot = {
  status: "unconfigured",
};

interface EncryptedData {
  iv: string;
  data: string;
}

function normalizeStoryLanguagePreference(
  value: unknown,
  uiLanguage: Language
): StoryLanguagePreference {
  if (value === "follow-ui") {
    return value;
  }

  if (typeof value === "string") {
    if (value === "zh") {
      return "zh-CN";
    }

    if (value === "en") {
      return "en";
    }

    return value as StoryLanguagePreference;
  }

  return uiLanguage === "zh" ? "zh-CN" : "en";
}

function normalizeDeepExplorationPreferences(
  value: unknown
): DeepExplorationPreferences {
  if (!value || typeof value !== "object") {
    return DEFAULT_DEEP_EXPLORATION_PREFERENCES;
  }

  const parsed = value as Partial<DeepExplorationPreferences>;
  return {
    lowCostMode:
      typeof parsed.lowCostMode === "boolean"
        ? parsed.lowCostMode
        : DEFAULT_DEEP_EXPLORATION_PREFERENCES.lowCostMode,
    autoContinue:
      typeof parsed.autoContinue === "boolean"
        ? parsed.autoContinue
        : DEFAULT_DEEP_EXPLORATION_PREFERENCES.autoContinue,
    maxTokensPerRequest:
      typeof parsed.maxTokensPerRequest === "number" &&
      Number.isFinite(parsed.maxTokensPerRequest)
        ? parsed.maxTokensPerRequest
        : DEFAULT_DEEP_EXPLORATION_PREFERENCES.maxTokensPerRequest,
    dailyTokenWarning:
      typeof parsed.dailyTokenWarning === "number" &&
      Number.isFinite(parsed.dailyTokenWarning)
        ? parsed.dailyTokenWarning
        : DEFAULT_DEEP_EXPLORATION_PREFERENCES.dailyTokenWarning,
  };
}

function normalizeReaderSettings(value: unknown): ReaderSettings {
  if (!value || typeof value !== "object") {
    return DEFAULT_READER_SETTINGS;
  }

  const parsed = value as Partial<ReaderSettings>;
  const parsedFont = (value as { font?: unknown }).font;
  const font = (() => {
    if (parsedFont === "noto-serif" || parsedFont === "noto-sans") {
      return parsedFont;
    }
    if (
      parsedFont === "system-serif" ||
      parsedFont === "noto-serif-sc" ||
      parsedFont === "lxgw-wenkai"
    ) {
      return "noto-serif";
    }
    if (parsedFont === "system-sans") {
      return "noto-sans";
    }
    if (parsedFont === "custom") {
      return "custom";
    }
    return DEFAULT_READER_SETTINGS.font;
  })();

  return {
    font,
    customFontFamily:
      typeof parsed.customFontFamily === "string"
        ? parsed.customFontFamily
        : undefined,
    lineHeight:
      parsed.lineHeight === 1.4 ||
      parsed.lineHeight === 1.6 ||
      parsed.lineHeight === 1.8 ||
      parsed.lineHeight === 2
        ? parsed.lineHeight
        : DEFAULT_READER_SETTINGS.lineHeight,
    letterSpacing:
      parsed.letterSpacing === "normal" ||
      parsed.letterSpacing === "0.02em" ||
      parsed.letterSpacing === "0.04em" ||
      parsed.letterSpacing === "0.06em"
        ? parsed.letterSpacing
        : DEFAULT_READER_SETTINGS.letterSpacing,
    textAlign:
      parsed.textAlign === "left" ||
      parsed.textAlign === "center" ||
      parsed.textAlign === "right" ||
      parsed.textAlign === "justify"
        ? parsed.textAlign
        : DEFAULT_READER_SETTINGS.textAlign,
  };
}

function normalizeUserProfile(value: unknown): UserProfile {
  if (!value || typeof value !== "object") {
    return DEFAULT_USER_PROFILE;
  }

  const parsed = value as Partial<UserProfile>;
  return {
    displayName:
      typeof parsed.displayName === "string"
        ? parsed.displayName.slice(0, 32)
        : "",
    avatarDataUrl:
      typeof parsed.avatarDataUrl === "string" &&
      parsed.avatarDataUrl.startsWith("data:image/")
        ? parsed.avatarDataUrl
        : undefined,
  };
}

function normalizePreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== "object") {
    return DEFAULT_PREFERENCES;
  }

  const parsed = raw as Partial<UserPreferences> & {
    storyLanguage?: string;
  };
  const uiLanguage = parsed.uiLanguage ?? DEFAULT_PREFERENCES.uiLanguage;

  return {
    ...DEFAULT_PREFERENCES,
    ...parsed,
    uiLanguage,
    syncMode: parsed.syncMode === "cloud" ? "cloud" : "local",
    profile: normalizeUserProfile(parsed.profile),
    deepExploration: normalizeDeepExplorationPreferences(
      parsed.deepExploration
    ),
    readerSettings: normalizeReaderSettings(parsed.readerSettings),
    storyLanguagePreference: normalizeStoryLanguagePreference(
      parsed.storyLanguagePreference ?? parsed.storyLanguage,
      uiLanguage
    ),
  };
}

function canUseLocalStorage(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const probeKey = "__goose-book-probe__";
    localStorage.setItem(probeKey, "1");
    localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function getPreferences(): UserPreferences {
  if (!canUseLocalStorage()) {
    return DEFAULT_PREFERENCES;
  }

  try {
    const stored = localStorage.getItem(KEYS.PREFERENCES);
    if (!stored) {
      return DEFAULT_PREFERENCES;
    }

    return normalizePreferences(JSON.parse(stored));
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: Partial<UserPreferences>): void {
  if (!canUseLocalStorage()) {
    return;
  }

  const current = getPreferences();
  const updated = normalizePreferences({ ...current, ...prefs });
  localStorage.setItem(KEYS.PREFERENCES, JSON.stringify(updated));
}

export function setUILanguage(lang: Language): void {
  savePreferences({ uiLanguage: lang });
}

export function setStoryLanguagePreference(
  storyLanguagePreference: StoryLanguagePreference
): void {
  savePreferences({ storyLanguagePreference });
}

export function setFontSize(size: number): void {
  savePreferences({ fontSize: size });
}

export function setNarrativeStylePreference(style?: NarrativeStyle): void {
  savePreferences({ narrativeStylePreference: style });
}

export function setSyncMode(syncMode: SyncMode): void {
  savePreferences({ syncMode });
}

function normalizeProfiles(profiles: ApiProfile[]): ApiProfile[] {
  if (profiles.length === 0) {
    return [];
  }

  let hasActive = false;

  const normalized = profiles.map((profile, index) => {
    const nextProfile: ApiProfile = {
      ...profile,
      name: profile.name.trim() || `Profile ${index + 1}`,
      endpoint: profile.endpoint.trim(),
      model: profile.model.trim(),
      isActive: Boolean(profile.isActive),
    };

    if (nextProfile.isActive && !hasActive) {
      hasActive = true;
      return nextProfile;
    }

    return {
      ...nextProfile,
      isActive: false,
    };
  });

  if (hasActive) {
    return normalized;
  }

  return normalized.map((profile, index) => ({
    ...profile,
    isActive: index === 0,
  }));
}

async function getKey(): Promise<CryptoKey> {
  const stored = localStorage.getItem(KEYS.ENCRYPTION_KEY);
  if (stored) {
    const raw = Uint8Array.from(atob(stored), (char) => char.charCodeAt(0));
    return crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
      "encrypt",
      "decrypt",
    ]);
  }

  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  const exported = await crypto.subtle.exportKey("raw", key);

  localStorage.setItem(
    KEYS.ENCRYPTION_KEY,
    btoa(String.fromCharCode(...new Uint8Array(exported)))
  );

  return key;
}

async function encrypt(plaintext: string): Promise<EncryptedData> {
  const key = await getKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded
  );

  return {
    iv: btoa(String.fromCharCode(...iv)),
    data: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
  };
}

async function decrypt(encrypted: EncryptedData): Promise<string> {
  const key = await getKey();
  const iv = Uint8Array.from(atob(encrypted.iv), (char) =>
    char.charCodeAt(0)
  );
  const data = Uint8Array.from(atob(encrypted.data), (char) =>
    char.charCodeAt(0)
  );
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );

  return new TextDecoder().decode(decrypted);
}

async function persistProfiles(profiles: ApiProfile[]): Promise<void> {
  if (!canUseLocalStorage()) {
    return;
  }

  const encrypted = await encrypt(JSON.stringify(normalizeProfiles(profiles)));
  localStorage.setItem(KEYS.API_PROFILES, JSON.stringify(encrypted));
}

export function getDeletedApiProfileIds(): string[] {
  if (!canUseLocalStorage()) {
    return [];
  }

  try {
    const stored = localStorage.getItem(KEYS.DELETED_API_PROFILE_IDS);
    if (!stored) {
      return [];
    }

    const parsed = JSON.parse(stored) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveDeletedApiProfileIds(profileIds: string[]): void {
  if (!canUseLocalStorage()) {
    return;
  }

  localStorage.setItem(
    KEYS.DELETED_API_PROFILE_IDS,
    JSON.stringify(Array.from(new Set(profileIds)))
  );
}

function markApiProfileDeleted(profileId: string): void {
  saveDeletedApiProfileIds([...getDeletedApiProfileIds(), profileId]);
}

async function migrateLegacyConfig(): Promise<ApiProfile[]> {
  const stored = localStorage.getItem(KEYS.LEGACY_LLM_CONFIG);
  if (!stored) {
    return [];
  }

  try {
    const encrypted = JSON.parse(stored) as EncryptedData;
    const decrypted = await decrypt(encrypted);
    const legacy = JSON.parse(decrypted) as LLMConfig;
    const now = new Date().toISOString();
    const profile: ApiProfile = {
      id: uuid(),
      name: "Default",
      provider: legacy.provider,
      apiKey: legacy.apiKey,
      endpoint: legacy.endpoint,
      model: legacy.model,
      maxTokens: legacy.maxTokens,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    await persistProfiles([profile]);
    localStorage.removeItem(KEYS.LEGACY_LLM_CONFIG);
    return [profile];
  } catch {
    return [];
  }
}

export async function getApiProfiles(): Promise<ApiProfile[]> {
  if (!canUseLocalStorage()) {
    return [];
  }

  try {
    const stored = localStorage.getItem(KEYS.API_PROFILES);
    if (!stored) {
      return migrateLegacyConfig();
    }

    const encrypted = JSON.parse(stored) as EncryptedData;
    const decrypted = await decrypt(encrypted);
    const parsed = JSON.parse(decrypted) as ApiProfile[];
    return normalizeProfiles(parsed);
  } catch {
    return [];
  }
}

export async function saveApiProfiles(profiles: ApiProfile[]): Promise<void> {
  await persistProfiles(profiles);
}

export async function getActiveApiProfile(): Promise<ApiProfile | null> {
  const profiles = await getApiProfiles();
  return profiles.find((profile) => profile.isActive) ?? null;
}

export async function saveLLMConfig(config: LLMConfig): Promise<void> {
  const current = await getApiProfiles();
  const now = new Date().toISOString();
  const active = current.find((profile) => profile.isActive);

  const profiles = active
    ? current.map((profile) =>
        profile.id === active.id
          ? {
              ...profile,
              ...config,
              isActive: true,
              updatedAt: now,
            }
          : {
              ...profile,
              isActive: false,
            }
      )
    : [
        {
          id: uuid(),
          name: "Default",
          ...config,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        },
      ];

  await persistProfiles(profiles);
}

export async function getLLMConfig(): Promise<LLMConfig | null> {
  const active = await getActiveApiProfile();
  if (!active) {
    return null;
  }

  return {
    provider: active.provider,
    apiKey: active.apiKey,
    endpoint: active.endpoint,
    model: active.model,
    maxTokens: active.maxTokens,
  };
}

export async function upsertApiProfile(
  input: Omit<ApiProfile, "createdAt" | "updatedAt">
): Promise<ApiProfile[]> {
  const profiles = await getApiProfiles();
  const now = new Date().toISOString();
  const existing = profiles.find((profile) => profile.id === input.id);

  const nextProfile: ApiProfile = existing
    ? {
        ...existing,
        ...input,
        updatedAt: now,
      }
    : {
        ...input,
        createdAt: now,
        updatedAt: now,
      };

  const nextProfiles = [
    ...profiles.filter((profile) => profile.id !== nextProfile.id),
    nextProfile,
  ].sort((left, right) => left.createdAt.localeCompare(right.createdAt));

  const normalized = nextProfiles.map((profile) => ({
    ...profile,
    isActive: input.isActive ? profile.id === nextProfile.id : profile.isActive,
  }));

  await persistProfiles(normalized);
  saveDeletedApiProfileIds(
    getDeletedApiProfileIds().filter((profileId) => profileId !== nextProfile.id)
  );
  return normalizeProfiles(normalized);
}

export async function activateApiProfile(profileId: string): Promise<ApiProfile[]> {
  const profiles = await getApiProfiles();
  const updated = profiles.map((profile) => ({
    ...profile,
    isActive: profile.id === profileId,
    updatedAt: profile.id === profileId ? new Date().toISOString() : profile.updatedAt,
  }));

  await persistProfiles(updated);
  return normalizeProfiles(updated);
}

export async function deleteApiProfile(profileId: string): Promise<ApiProfile[]> {
  const profiles = await getApiProfiles();
  const filtered = profiles.filter((profile) => profile.id !== profileId);
  await persistProfiles(filtered);
  markApiProfileDeleted(profileId);
  return normalizeProfiles(filtered);
}

export async function testLLMConnection(
  config: LLMConfig
): Promise<{ success: boolean; error?: string }> {
  try {
    const isClaude = config.provider === "claude";
    const url = isClaude
      ? `${config.endpoint}/messages`
      : `${config.endpoint}/chat/completions`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (isClaude) {
      headers["x-api-key"] = config.apiKey;
      headers["anthropic-version"] = "2023-06-01";
      headers["anthropic-dangerous-direct-browser-access"] = "true";
    } else {
      headers.Authorization = `Bearer ${config.apiKey}`;
    }

    const body = isClaude
      ? {
          model: config.model,
          max_tokens: 5,
          messages: [{ role: "user", content: "Hi" }],
        }
      : {
          model: config.model,
          max_tokens: 5,
          messages: [{ role: "user", content: "Hi" }],
        };

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      return {
        success: false,
        error: data.error?.message ?? `HTTP ${response.status}`,
      };
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function exportSettingsSnapshot(): Promise<{
  preferences: UserPreferences;
  apiProfiles: ApiProfile[];
  deletedApiProfileIds: string[];
  narrativeStylePresets: NarrativeStylePreset[];
}> {
  return {
    preferences: getPreferences(),
    apiProfiles: await getApiProfiles(),
    deletedApiProfileIds: getDeletedApiProfileIds(),
    narrativeStylePresets: getNarrativeStylePresets(),
  };
}

export async function importSettingsSnapshot(
  snapshot: {
    preferences?: UserPreferences;
    apiProfiles?: ApiProfile[];
    deletedApiProfileIds?: string[];
    narrativeStylePresets?: NarrativeStylePreset[];
  },
  mode: "merge" | "overwrite"
): Promise<void> {
  const currentPreferences = getPreferences();
  const currentProfiles = await getApiProfiles();
  const deletedApiProfileIds = Array.from(
    new Set([
      ...getDeletedApiProfileIds(),
      ...(snapshot.deletedApiProfileIds ?? []),
    ])
  );
  const currentNarrativeStylePresets = getNarrativeStylePresets();

  const nextPreferences =
    mode === "overwrite"
      ? normalizePreferences(snapshot.preferences)
      : normalizePreferences({
          ...currentPreferences,
          ...snapshot.preferences,
          syncMode: currentPreferences.syncMode,
        });

  const nextProfiles =
    mode === "overwrite"
      ? normalizeProfiles(snapshot.apiProfiles ?? [])
      : normalizeProfiles([
          ...currentProfiles,
          ...(snapshot.apiProfiles ?? []).filter(
            (incoming) =>
              !deletedApiProfileIds.includes(incoming.id) &&
              !currentProfiles.some((profile) => profile.id === incoming.id)
          ),
        ]);

  const nextNarrativeStylePresets =
    mode === "overwrite"
      ? snapshot.narrativeStylePresets ?? []
      : [
          ...currentNarrativeStylePresets.filter(
            (preset) =>
              !(snapshot.narrativeStylePresets ?? []).some(
                (incoming) => incoming.id === preset.id
              )
          ),
          ...(snapshot.narrativeStylePresets ?? []),
        ].sort((left, right) => left.createdAt.localeCompare(right.createdAt));

  savePreferences(nextPreferences);
  await persistProfiles(nextProfiles);
  saveDeletedApiProfileIds(deletedApiProfileIds);
  saveNarrativeStylePresets(nextNarrativeStylePresets);
}

export function getNarrativeStylePresets(): NarrativeStylePreset[] {
  if (!canUseLocalStorage()) {
    return [];
  }

  try {
    const stored = localStorage.getItem(KEYS.NARRATIVE_STYLE_PRESETS);
    if (!stored) {
      return [];
    }

    const parsed = JSON.parse(stored) as NarrativeStylePreset[];
    return parsed.sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  } catch {
    return [];
  }
}

export function saveNarrativeStylePresets(
  presets: NarrativeStylePreset[]
): void {
  if (!canUseLocalStorage()) {
    return;
  }

  localStorage.setItem(
    KEYS.NARRATIVE_STYLE_PRESETS,
    JSON.stringify(
      presets.sort((left, right) => left.createdAt.localeCompare(right.createdAt))
    )
  );
}

export function upsertNarrativeStylePreset(
  preset: Omit<NarrativeStylePreset, "createdAt" | "updatedAt"> & {
    createdAt?: string;
  }
): NarrativeStylePreset[] {
  const presets = getNarrativeStylePresets();
  const now = new Date().toISOString();
  const nextPreset: NarrativeStylePreset = {
    ...preset,
    createdAt:
      presets.find((item) => item.id === preset.id)?.createdAt ??
      preset.createdAt ??
      now,
    updatedAt: now,
  };

  const nextPresets = [
    ...presets.filter((item) => item.id !== nextPreset.id),
    nextPreset,
  ];
  saveNarrativeStylePresets(nextPresets);
  return nextPresets;
}

export function deleteNarrativeStylePreset(id: string): NarrativeStylePreset[] {
  const nextPresets = getNarrativeStylePresets().filter((preset) => preset.id !== id);
  saveNarrativeStylePresets(nextPresets);
  return nextPresets;
}

export function getSyncProviderConfig(): SyncProviderConfig | null {
  if (!canUseLocalStorage()) {
    return null;
  }

  try {
    const stored = localStorage.getItem(KEYS.SUPABASE_SYNC_CONFIG);
    if (!stored) {
      return null;
    }

    const parsed = JSON.parse(stored) as Partial<SyncProviderConfig>;
    if (
      typeof parsed.projectUrl !== "string" ||
      typeof parsed.publishableKey !== "string"
    ) {
      return null;
    }

    return {
      projectUrl: parsed.projectUrl.trim(),
      publishableKey: parsed.publishableKey.trim(),
      tableName:
        typeof parsed.tableName === "string" && parsed.tableName.trim()
          ? parsed.tableName.trim()
          : "user_snapshots",
    };
  } catch {
    return null;
  }
}

export function saveSyncProviderConfig(config: SyncProviderConfig): void {
  if (!canUseLocalStorage()) {
    return;
  }

  localStorage.setItem(
    KEYS.SUPABASE_SYNC_CONFIG,
    JSON.stringify({
      projectUrl: config.projectUrl.trim(),
      publishableKey: config.publishableKey.trim(),
      tableName: config.tableName.trim() || "user_snapshots",
    })
  );
}

export function clearSyncProviderConfig(): void {
  if (!canUseLocalStorage()) {
    return;
  }

  localStorage.removeItem(KEYS.SUPABASE_SYNC_CONFIG);
}

export function getSyncRuntimeSnapshot(): SyncRuntimeSnapshot {
  if (!canUseLocalStorage()) {
    return DEFAULT_SYNC_RUNTIME;
  }

  try {
    const stored = localStorage.getItem(KEYS.SYNC_RUNTIME);
    if (!stored) {
      return DEFAULT_SYNC_RUNTIME;
    }

    const parsed = JSON.parse(stored) as Partial<SyncRuntimeSnapshot>;
    return {
      status: parsed.status ?? DEFAULT_SYNC_RUNTIME.status,
      userEmail: parsed.userEmail,
      lastSyncedAt: parsed.lastSyncedAt,
      lastError: parsed.lastError,
    };
  } catch {
    return DEFAULT_SYNC_RUNTIME;
  }
}

export function saveSyncRuntimeSnapshot(
  runtime: Partial<SyncRuntimeSnapshot>
): SyncRuntimeSnapshot {
  if (!canUseLocalStorage()) {
    return {
      ...DEFAULT_SYNC_RUNTIME,
      ...runtime,
    };
  }

  const next = {
    ...getSyncRuntimeSnapshot(),
    ...runtime,
  };
  localStorage.setItem(KEYS.SYNC_RUNTIME, JSON.stringify(next));
  return next;
}

export function clearSyncRuntimeSnapshot(): void {
  if (!canUseLocalStorage()) {
    return;
  }

  localStorage.removeItem(KEYS.SYNC_RUNTIME);
}
