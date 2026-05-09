"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NarrativeStyleSelector } from "@/components/shared/NarrativeStyleSelector";
import {
  APP_ENVIRONMENT,
  APP_VERSION,
  LAYERS,
  STORY_LANGUAGE_OPTIONS,
  getStoryLanguageLabel,
} from "@/constants";
import {
  ExportService,
  TOKEN_USAGE_UPDATED_EVENT,
  type ExportCollection,
  formatFileSize,
  mergeRemoteSnapshotIntoLocal,
  mergeAndUploadSnapshot,
  requestMagicLink,
  signOutFromSync,
  signInWithSyncOAuth,
  subscribeToSnapshotChanges,
  summarizeInterestProfile,
  summarizeTokenUsage,
  uploadLocalSnapshot,
  getSyncSession,
} from "@/lib/services";
import {
  clearHistory,
  clearTokenUsage,
  exportAppData,
  getAllTokenUsage,
  importAppData,
} from "@/lib/storage";
import {
  clearSyncProviderConfig,
  clearSyncRuntimeSnapshot,
  exportSettingsSnapshot,
  getSyncRuntimeSnapshot,
  importSettingsSnapshot,
  saveSyncRuntimeSnapshot,
  testLLMConnection,
} from "@/lib/storage/localstorage";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import type {
  ApiProfile,
  ExportConfig,
  LLMConfig,
  NarrativeStyle,
  NarrativeStylePreset,
  SyncProviderConfig,
  SyncRuntimeSnapshot,
  StoryLanguagePreference,
  TokenUsageRecord,
  VersionInfoSnapshot,
} from "@/types";

interface BackupPayload {
  type: "goose-book-backup";
  version: 1;
  exportedAt: string;
  settings: Awaited<ReturnType<typeof exportSettingsSnapshot>>;
  appData: Awaited<ReturnType<typeof exportAppData>>;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}

interface ProfileFormState extends LLMConfig {
  id: string;
  name: string;
  isActive: boolean;
}

type BatchExportScope = "favorites" | "tag" | "learning-path" | "journal";
type SettingsTab =
  | "general"
  | "api"
  | "reading"
  | "narrative"
  | "sync"
  | "about";

const EMPTY_PROFILE_FORM: ProfileFormState = {
  id: "new-profile",
  name: "",
  provider: "openai",
  apiKey: "",
  endpoint: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  maxTokens: 4000,
  isActive: false,
};

const HOSTED_SYNC_CONFIG: SyncProviderConfig = {
  projectUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  tableName: "user_snapshots",
};

const SETTINGS_TABS: Array<{
  id: SettingsTab;
  label: { zh: string; en: string };
}> = [
  { id: "general", label: { zh: "通用", en: "General" } },
  { id: "api", label: { zh: "API", en: "API" } },
  { id: "reading", label: { zh: "阅读", en: "Reading" } },
  { id: "narrative", label: { zh: "叙事风格", en: "Narrative" } },
  { id: "sync", label: { zh: "同步与备份", en: "Sync & Backup" } },
  { id: "about", label: { zh: "关于", en: "About" } },
];

function getSettingsTabFromLocation(): SettingsTab | null {
  if (typeof window === "undefined") {
    return null;
  }

  const queryTab = new URLSearchParams(window.location.search).get("tab");
  const hashTab = window.location.hash.replace("#", "");
  const requested = (queryTab || hashTab) as SettingsTab;
  return SETTINGS_TABS.some((tab) => tab.id === requested) ? requested : null;
}

export default function SettingsPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportServiceRef = useRef(new ExportService());
  const {
    activateApiProfileAction,
    apiProfiles,
    deleteNarrativeStylePresetAction,
    deleteApiProfileAction,
    loadPreferences,
    narrativeStylePresets,
    preferences,
    refreshStorageMode,
    setDeepExplorationPreferences,
    setFontSize,
    setNarrativeStylePreference,
    setPreferredDepth,
    setReaderSettings,
    setSyncMode,
    setStoryLanguagePreference,
    setTheme,
    setUILanguage,
    storageMode,
    t,
    upsertNarrativeStylePresetAction,
    upsertApiProfileAction,
  } = usePreferencesStore();
  const {
    favorites,
    history,
    journal,
    loadFavorites,
    loadHistory,
    loadJournal,
    loadLearningPaths,
    loadStories,
    learningPaths,
    stories,
  } = useStoryStore();

  const [isApiExpanded, setIsApiExpanded] = useState(apiProfiles.length === 0);
  const [apiPanelInitialized, setApiPanelInitialized] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    apiProfiles[0]?.id ?? "new-profile"
  );
  const [profileForm, setProfileForm] = useState<ProfileFormState>(
    EMPTY_PROFILE_FORM
  );
  const [testStatus, setTestStatus] = useState<"idle" | "testing" | "success" | "error">(
    "idle"
  );
  const [testError, setTestError] = useState("");
  const [tokenRecords, setTokenRecords] = useState<TokenUsageRecord[]>([]);
  const [backupPreview, setBackupPreview] = useState<BackupPayload | null>(null);
  const [restoreMode, setRestoreMode] = useState<"merge" | "overwrite">("merge");
  const [restoreMessage, setRestoreMessage] = useState("");
  const [visibleHistoryCount, setVisibleHistoryCount] = useState(20);
  const [visibleFavoritesCount, setVisibleFavoritesCount] = useState(12);
  const [batchExportScope, setBatchExportScope] =
    useState<BatchExportScope>("favorites");
  const [batchExportTag, setBatchExportTag] = useState("");
  const [batchExportPathId, setBatchExportPathId] = useState("");
  const [journalWindowDays, setJournalWindowDays] = useState(7);
  const [batchExportFormat, setBatchExportFormat] =
    useState<ExportConfig["format"]>("markdown");
  const [batchExportMessage, setBatchExportMessage] = useState("");
  const [isBatchExporting, setIsBatchExporting] = useState(false);
  const [syncConfigForm, setSyncConfigForm] = useState<
    SyncProviderConfig & { email: string }
  >({
    ...HOSTED_SYNC_CONFIG,
    email: "",
  });
  const [syncRuntime, setSyncRuntime] = useState<SyncRuntimeSnapshot>({
    status: "unconfigured",
  });
  const [isSyncBusy, setIsSyncBusy] = useState(false);
  const [installPromptEvent, setInstallPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    () => getSettingsTabFromLocation() ?? "general"
  );
  const [clearTokensAlongsideHistory, setClearTokensAlongsideHistory] =
    useState(false);
  const [styleEditorId, setStyleEditorId] = useState<NarrativeStyle | "new-style">(
    "new-style"
  );
  const [isStyleModalOpen, setIsStyleModalOpen] = useState(false);
  const [styleImportText, setStyleImportText] = useState("");
  const [styleImportPreview, setStyleImportPreview] = useState<{
    name: string;
    description: string;
    promptInstruction: string;
    examples: string[];
  } | null>(null);
  const [styleForm, setStyleForm] = useState<{
    id: NarrativeStyle | "new-style";
    name: string;
    description: string;
    promptInstruction: string;
    examples: string;
    source: NarrativeStylePreset["source"];
  }>({
    id: "new-style",
    name: "",
    description: "",
    promptInstruction: "",
    examples: "",
    source: "custom",
  });

  const activeProfile = useMemo(
    () => apiProfiles.find((profile) => profile.isActive) ?? null,
    [apiProfiles]
  );
  const allExportTags = useMemo(
    () =>
      Array.from(
        new Set([
          ...stories.flatMap((story) => story.tags),
          ...journal.flatMap((entry) => entry.tags),
        ])
      ).sort((left, right) => left.localeCompare(right)),
    [journal, stories]
  );
  const selectedLearningPath = useMemo(
    () => learningPaths.find((path) => path.id === batchExportPathId) ?? null,
    [batchExportPathId, learningPaths]
  );
  const activeStylePreset = useMemo(
    () =>
      narrativeStylePresets.find((preset) => preset.id === styleEditorId) ?? null,
    [narrativeStylePresets, styleEditorId]
  );

  const tokenSummary = useMemo(
    () => summarizeTokenUsage(tokenRecords),
    [tokenRecords]
  );
  const interestProfile = useMemo(
    () => summarizeInterestProfile(journal, stories),
    [journal, stories]
  );
  const feedbackCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const story of stories) {
      for (const feedback of story.feedback) {
        counts.set(feedback.kind, (counts.get(feedback.kind) ?? 0) + 1);
      }
    }
    return counts;
  }, [stories]);

  const versionInfo = useMemo<VersionInfoSnapshot>(() => {
    const apiStatus: VersionInfoSnapshot["apiStatus"] = !activeProfile
      ? "unconfigured"
      : activeProfile.lastTestStatus === "success"
      ? "available"
      : activeProfile.lastTestStatus === "failed"
      ? "failed"
      : "configured";

    return {
      appVersion: APP_VERSION,
      environment: APP_ENVIRONMENT,
      storageMode,
      apiStatus,
      activeProvider: activeProfile?.provider,
      activeModel: activeProfile?.model,
      lastTestedAt: activeProfile?.lastTestedAt,
    };
  }, [activeProfile, storageMode]);

  const hasSyncConfig = Boolean(
    syncConfigForm.projectUrl.trim() && syncConfigForm.publishableKey.trim()
  );
  const canRunCloudSync =
    hasSyncConfig &&
    preferences.syncMode === "cloud" &&
    syncRuntime.status === "authenticated";
  const syncStatusLabel =
    preferences.uiLanguage === "zh"
      ? {
          unconfigured: "未配置",
          ready: "已配置",
          authenticating: "等待邮箱登录",
          authenticated: "已登录",
          syncing: "同步中",
          error: "配置错误",
        }[syncRuntime.status]
      : {
          unconfigured: "Unconfigured",
          ready: "Configured",
          authenticating: "Waiting for email sign-in",
          authenticated: "Signed in",
          syncing: "Syncing",
          error: "Error",
        }[syncRuntime.status];

  useEffect(() => {
    loadHistory();
    loadFavorites();
    loadJournal();
    loadLearningPaths();
    loadStories();
    refreshStorageMode();
    getAllTokenUsage()
      .then(setTokenRecords)
      .catch(() => setTokenRecords([]));
  }, [
    loadFavorites,
    loadHistory,
    loadJournal,
    loadLearningPaths,
    loadStories,
    refreshStorageMode,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const refreshTokenRecords = () => {
      void getAllTokenUsage()
        .then(setTokenRecords)
        .catch(() => setTokenRecords([]));
    };

    window.addEventListener(TOKEN_USAGE_UPDATED_EVENT, refreshTokenRecords);
    return () =>
      window.removeEventListener(TOKEN_USAGE_UPDATED_EVENT, refreshTokenRecords);
  }, []);

  useEffect(() => {
    const runtime = getSyncRuntimeSnapshot();
    const hasHostedSyncConfig = Boolean(
      HOSTED_SYNC_CONFIG.projectUrl && HOSTED_SYNC_CONFIG.publishableKey
    );
    const nextRuntime =
      hasHostedSyncConfig && runtime.status === "unconfigured"
        ? saveSyncRuntimeSnapshot({
            status: "ready",
            lastError: undefined,
          })
        : runtime;
    setSyncConfigForm((current) => ({
      ...current,
      ...HOSTED_SYNC_CONFIG,
    }));
    setSyncRuntime(nextRuntime);
  }, []);

  useEffect(() => {
    if (!HOSTED_SYNC_CONFIG.projectUrl || !HOSTED_SYNC_CONFIG.publishableKey) {
      return;
    }

    void getSyncSession(HOSTED_SYNC_CONFIG)
      .then((session) => {
        if (!session?.user.email) {
          return;
        }

        const nextRuntime = saveSyncRuntimeSnapshot({
          status: "authenticated",
          userEmail: session.user.email,
          lastError: undefined,
        });
        setSyncRuntime(nextRuntime);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const syncTabFromLocation = () => {
      const requested = getSettingsTabFromLocation();
      if (requested) {
        setActiveTab(requested);
      }
    };

    syncTabFromLocation();
    window.addEventListener("hashchange", syncTabFromLocation);
    window.addEventListener("popstate", syncTabFromLocation);
    return () => {
      window.removeEventListener("hashchange", syncTabFromLocation);
      window.removeEventListener("popstate", syncTabFromLocation);
    };
  }, []);

  const handleTabChange = (tab: SettingsTab) => {
    setActiveTab(tab);
  };

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const updateOnlineState = () => setIsOffline(!window.navigator.onLine);
    const updateStandaloneState = () => {
      setIsStandalone(
        window.matchMedia("(display-mode: standalone)").matches ||
          // @ts-expect-error legacy iOS Safari
          window.navigator.standalone === true
      );
    };

    updateOnlineState();
    updateStandaloneState();
    window.addEventListener("online", updateOnlineState);
    window.addEventListener("offline", updateOnlineState);

    return () => {
      window.removeEventListener("online", updateOnlineState);
      window.removeEventListener("offline", updateOnlineState);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPromptEvent(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPromptEvent(null);
      setIsStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  useEffect(() => {
    if (!apiPanelInitialized) {
      setIsApiExpanded(apiProfiles.length === 0);
      if (apiProfiles.length > 0) {
        setApiPanelInitialized(true);
      }
    }

    if (apiProfiles.length === 0) {
      setIsApiExpanded(true);
      setSelectedProfileId("new-profile");
      setProfileForm(EMPTY_PROFILE_FORM);
      return;
    }

    if (!apiProfiles.some((profile) => profile.id === selectedProfileId)) {
      const fallbackProfile = activeProfile ?? apiProfiles[0];
      setSelectedProfileId(fallbackProfile.id);
    }

    if (!isApiExpanded) {
      return;
    }

    const selected =
      apiProfiles.find((profile) => profile.id === selectedProfileId) ?? null;

    if (!selected) {
      return;
    }

    setProfileForm({
      id: selected.id,
      name: selected.name,
      provider: selected.provider,
      apiKey: selected.apiKey,
      endpoint: selected.endpoint,
      model: selected.model,
      maxTokens: selected.maxTokens,
      isActive: selected.isActive,
    });
    if (!apiPanelInitialized) {
      setApiPanelInitialized(true);
    }
  }, [
    activeProfile,
    apiPanelInitialized,
    apiProfiles,
    isApiExpanded,
    selectedProfileId,
  ]);

  useEffect(() => {
    if (styleEditorId === "new-style") {
      setStyleForm({
        id: "new-style",
        name: "",
        description: "",
        promptInstruction: "",
        examples: "",
        source: "custom",
      });
      return;
    }

    if (!activeStylePreset) {
      return;
    }

    setStyleForm({
      id: activeStylePreset.id,
      name: activeStylePreset.name,
      description: activeStylePreset.description,
      promptInstruction: activeStylePreset.promptInstruction,
      examples: activeStylePreset.examples?.join("\n") ?? "",
      source: activeStylePreset.source,
    });
  }, [activeStylePreset, styleEditorId]);

  const handleAddProfile = () => {
    setIsApiExpanded(true);
    setSelectedProfileId("new-profile");
    setProfileForm({
      ...EMPTY_PROFILE_FORM,
      isActive: apiProfiles.length === 0,
    });
    setTestStatus("idle");
    setTestError("");
  };

  const handleSaveStylePreset = () => {
    const id: NarrativeStyle =
      styleForm.id === "new-style"
        ? (`custom:${Date.now()}` as const)
        : styleForm.id;

    upsertNarrativeStylePresetAction({
      id,
      name: styleForm.name.trim() || "Custom Style",
      description: styleForm.description.trim(),
      promptInstruction: styleForm.promptInstruction.trim(),
      examples: styleForm.examples
        .split("\n")
        .map((value) => value.trim())
        .filter(Boolean),
      source: styleForm.source,
    });
    setStyleEditorId(id);
    setIsStyleModalOpen(false);
  };

  const handleExportStylePreset = (preset: NarrativeStylePreset) => {
    const payload = {
      type: "goosebook-narrative-style",
        version: 1,
        name: preset.name,
        description: preset.description,
        promptInstruction: preset.promptInstruction,
        examples: preset.examples ?? [],
      };

    void navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
  };

  const handleImportStylePreset = () => {
    try {
      const parsed = JSON.parse(styleImportText) as {
        type: string;
        version: number;
        name: string;
        description: string;
        promptInstruction: string;
        examples?: string[];
      };

      if (
        parsed.type !== "goosebook-narrative-style" ||
        typeof parsed.name !== "string" ||
        typeof parsed.description !== "string" ||
        typeof parsed.promptInstruction !== "string" ||
        (parsed.examples !== undefined &&
          (!Array.isArray(parsed.examples) ||
            parsed.examples.some((value) => typeof value !== "string"))) ||
        parsed.promptInstruction.length > 4000
      ) {
        throw new Error("invalid");
      }

      setStyleImportPreview({
        name: parsed.name,
        description: parsed.description,
        promptInstruction: parsed.promptInstruction,
        examples: parsed.examples ?? [],
      });
      setRestoreMessage("");
    } catch {
      setRestoreMessage(t("settings.invalidBackup"));
    }
  };

  const handleConfirmImportStylePreset = (editAfterImport: boolean) => {
    if (!styleImportPreview) {
      return;
    }

    const id = `custom:imported-${Date.now()}` as const;
    upsertNarrativeStylePresetAction({
      id,
      name: styleImportPreview.name,
      description: styleImportPreview.description,
      promptInstruction: styleImportPreview.promptInstruction,
      examples: styleImportPreview.examples,
      source: "imported",
    });

    if (editAfterImport) {
      setStyleEditorId(id);
      setStyleForm({
        id,
        name: styleImportPreview.name,
        description: styleImportPreview.description,
        promptInstruction: styleImportPreview.promptInstruction,
        examples: styleImportPreview.examples.join("\n"),
        source: "imported",
      });
    } else {
      setIsStyleModalOpen(false);
    }

    setStyleImportPreview(null);
    setStyleImportText("");
  };

  const handleSelectProfile = (profile: ApiProfile) => {
    setIsApiExpanded(true);
    setSelectedProfileId(profile.id);
    setProfileForm({
      id: profile.id,
      name: profile.name,
      provider: profile.provider,
      apiKey: profile.apiKey,
      endpoint: profile.endpoint,
      model: profile.model,
      maxTokens: profile.maxTokens,
      isActive: profile.isActive,
    });
    setTestStatus("idle");
    setTestError("");
  };

  const handleProfileFieldChange = <
    Key extends keyof ProfileFormState,
  >(
    key: Key,
    value: ProfileFormState[Key]
  ) => {
    setProfileForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleTestProfile = async () => {
    setTestStatus("testing");
    setTestError("");

    const result = await testLLMConnection({
      provider: profileForm.provider,
      apiKey: profileForm.apiKey,
      endpoint: profileForm.endpoint,
      model: profileForm.model,
      maxTokens: profileForm.maxTokens,
    });

    setTestStatus(result.success ? "success" : "error");
    setTestError(result.error ?? "");

    if (profileForm.id !== "new-profile") {
      await upsertApiProfileAction({
        ...profileForm,
        lastTestedAt: new Date().toISOString(),
        lastTestStatus: result.success ? "success" : "failed",
      });
    }
  };

  const handleSaveProfile = async () => {
    const trimmedName = profileForm.name.trim();
    const id =
      profileForm.id === "new-profile"
        ? `profile-${Date.now()}`
        : profileForm.id;

    await upsertApiProfileAction({
      ...profileForm,
      id,
      name: trimmedName || `Profile ${apiProfiles.length + 1}`,
      isActive: profileForm.isActive,
    });

    setSelectedProfileId(id);
    if (profileForm.isActive) {
      await activateApiProfileAction(id);
    }

    setIsApiExpanded(false);
  };

  const handleDeleteProfile = async (profile: ApiProfile) => {
    if (
      !window.confirm(
        `${t("settings.deleteProfile")} "${profile.name}"?`
      )
    ) {
      return;
    }

    await deleteApiProfileAction(profile.id);
    setIsApiExpanded(false);
  };

  const handleExportBackup = async () => {
    const payload: BackupPayload = {
      type: "goose-book-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: await exportSettingsSnapshot(),
      appData: await exportAppData(),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `goose-book-backup-${payload.exportedAt.slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const text = await file.text();

    try {
      const parsed = JSON.parse(text) as BackupPayload;
      if (parsed.type !== "goose-book-backup") {
        throw new Error("Invalid backup");
      }

      setBackupPreview(parsed);
      setRestoreMessage("");
    } catch {
      setBackupPreview(null);
      setRestoreMessage(t("settings.invalidBackup"));
    }
  };

  const handleRestoreBackup = async () => {
    if (!backupPreview) {
      return;
    }

    await importSettingsSnapshot(backupPreview.settings, restoreMode);
    await importAppData(backupPreview.appData, restoreMode);
    await Promise.all([
      loadPreferences(),
      loadStories(),
      loadHistory(),
      loadFavorites(),
      loadJournal(),
      loadLearningPaths(),
      refreshStorageMode(),
    ]);
    setTokenRecords(await getAllTokenUsage());
    setRestoreMessage(t("settings.importSuccess"));
  };

  const handleClearHistory = async () => {
    await clearHistory();
    if (clearTokensAlongsideHistory) {
      await clearTokenUsage();
      setTokenRecords([]);
    }

    await loadHistory();
  };

  const historyItems = history.slice(0, visibleHistoryCount);
  const favoriteItems = favorites.slice(0, visibleFavoritesCount);

  const batchExportCollection = useMemo<ExportCollection>(() => {
    const storyById = new Map(stories.map((story) => [story.id, story]));

    if (batchExportScope === "favorites") {
      return {
        slug: "favorites",
        title: "Favorites Collection",
        description: `${favorites.length} saved stories`,
        stories: favorites,
      };
    }

    if (batchExportScope === "tag") {
      const filteredStories = stories.filter((story) =>
        batchExportTag ? story.tags.includes(batchExportTag) : false
      );
      return {
        slug: batchExportTag || "tag",
        title: batchExportTag
          ? `Tag — ${batchExportTag}`
          : "Tag Collection",
        description: batchExportTag
          ? `Stories connected to #${batchExportTag}`
          : "Select a tag to export",
        stories: filteredStories,
      };
    }

    if (batchExportScope === "learning-path") {
      const linkedStories = (selectedLearningPath?.steps ?? [])
        .flatMap((step) => (step.storyId ? [storyById.get(step.storyId)] : []))
        .filter(Boolean) as typeof stories;

      return {
        slug: selectedLearningPath?.id ?? "learning-path",
        title: selectedLearningPath?.goal || "Learning Path Export",
        description: selectedLearningPath
          ? `${selectedLearningPath.steps.length} steps`
          : "Select a saved learning path",
        stories: linkedStories,
        learningPath: selectedLearningPath ?? undefined,
      };
    }

    const cutoff = new Date(Date.now() - journalWindowDays * 24 * 60 * 60 * 1000);
    const journalStories = journal
      .filter((entry) => new Date(entry.createdAt) >= cutoff)
      .flatMap((entry) => {
        const story = storyById.get(entry.storyId);
        return story ? [story] : [];
      });

    return {
      slug: `journal-${journalWindowDays}d`,
      title: `Curiosity Journal — Last ${journalWindowDays} Days`,
      description: `${journalStories.length} stories from your recent journal`,
      stories: journalStories,
      prefaceMarkdown: journal
        .filter((entry) => new Date(entry.createdAt) >= cutoff)
        .map(
          (entry) =>
            `- **${entry.title}** (${entry.createdAt.slice(0, 10)}) — ${entry.summary}`
        )
        .join("\n"),
    };
  }, [
    batchExportScope,
    batchExportTag,
    favorites,
    journal,
    journalWindowDays,
    selectedLearningPath,
    stories,
  ]);

  const batchExportPreview = useMemo(
    () =>
      exportServiceRef.current.estimateCollection(
        batchExportCollection,
        batchExportFormat
      ),
    [batchExportCollection, batchExportFormat]
  );

  const handleBatchExport = async (format: ExportConfig["format"]) => {
    if (
      batchExportCollection.stories.length === 0 &&
      !batchExportCollection.learningPath
    ) {
      setBatchExportMessage(t("general.noResults"));
      return;
    }

    setIsBatchExporting(true);
    setBatchExportFormat(format);
    setBatchExportMessage("");

    try {
      const result = await exportServiceRef.current.exportCollection(
        batchExportCollection,
        {
          format,
          includeCuriosityLinks: true,
          includeMetadata: true,
          printFriendly: format === "pdf",
        }
      );

      exportServiceRef.current.downloadFile(result.blob, result.filename);
      setBatchExportMessage(
        `${result.exportedCount} ${
          preferences.uiLanguage === "zh" ? "个故事已导出" : "stories exported"
        } · ${formatFileSize(result.blob.size)}`
      );
    } catch (error) {
      setBatchExportMessage(
        error instanceof Error ? error.message : t("general.error")
      );
    } finally {
      setIsBatchExporting(false);
    }
  };

  const handleSaveSyncConfig = async () => {
    const nextRuntime = saveSyncRuntimeSnapshot({
      status:
        HOSTED_SYNC_CONFIG.projectUrl && HOSTED_SYNC_CONFIG.publishableKey
          ? "ready"
          : "unconfigured",
      lastError: undefined,
    });
    setSyncRuntime(nextRuntime);

    try {
      const session = await getSyncSession({
        ...HOSTED_SYNC_CONFIG,
      });
      if (session?.user.email) {
        const authenticatedRuntime = saveSyncRuntimeSnapshot({
          status: "authenticated",
          userEmail: session.user.email,
          lastError: undefined,
        });
        setSyncRuntime(authenticatedRuntime);
      }
    } catch {
      // Keep the saved configuration even if the session probe fails.
    }
  };

  const refreshAfterSync = useCallback(
    async (lastSyncedAt: string, userEmail?: string) => {
      await Promise.all([
        loadPreferences(),
        loadStories(),
        loadHistory(),
        loadFavorites(),
        loadJournal(),
        loadLearningPaths(),
        refreshStorageMode(),
      ]);
      setTokenRecords(await getAllTokenUsage());
      const nextRuntime = saveSyncRuntimeSnapshot({
        status: "authenticated",
        userEmail,
        lastSyncedAt,
        lastError: undefined,
      });
      setSyncRuntime(nextRuntime);
    },
    [
      loadFavorites,
      loadHistory,
      loadJournal,
      loadLearningPaths,
      loadPreferences,
      loadStories,
      refreshStorageMode,
    ]
  );

  useEffect(() => {
    if (!canRunCloudSync) {
      return;
    }

    const config = {
      projectUrl: syncConfigForm.projectUrl,
      publishableKey: syncConfigForm.publishableKey,
      tableName: syncConfigForm.tableName,
    };
    let disposed = false;
    let cleanup: undefined | (() => void | Promise<void>);

    void subscribeToSnapshotChanges(config, async (snapshot) => {
      if (disposed) {
        return;
      }

      await mergeRemoteSnapshotIntoLocal(snapshot);
      const session = await getSyncSession(config).catch(() => null);
      if (disposed) {
        return;
      }

      await refreshAfterSync(snapshot.updatedAt, session?.user.email);
    })
      .then((nextCleanup) => {
        if (disposed) {
          void nextCleanup();
          return;
        }

        cleanup = nextCleanup;
      })
      .catch(() => undefined);

    return () => {
      disposed = true;
      if (cleanup) {
        void cleanup();
      }
    };
  }, [
    canRunCloudSync,
    refreshAfterSync,
    syncConfigForm.projectUrl,
    syncConfigForm.publishableKey,
    syncConfigForm.tableName,
  ]);

  const handleRequestMagicLink = async () => {
    if (!syncConfigForm.projectUrl.trim() || !syncConfigForm.publishableKey.trim()) {
      return;
    }

    setIsSyncBusy(true);
    setSyncMode("cloud");
    const nextRuntime = saveSyncRuntimeSnapshot({
      status: "authenticating",
      lastError: undefined,
    });
    setSyncRuntime(nextRuntime);

    try {
      await requestMagicLink(
        {
          projectUrl: syncConfigForm.projectUrl,
          publishableKey: syncConfigForm.publishableKey,
          tableName: syncConfigForm.tableName,
        },
        syncConfigForm.email,
        `${window.location.origin}/settings?tab=sync&sync=callback`
      );
    } catch (error) {
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError: error instanceof Error ? error.message : t("general.error"),
      });
      setSyncRuntime(failedRuntime);
    } finally {
      setIsSyncBusy(false);
    }
  };

  const handleOAuthSyncSignIn = async (provider: "google" | "apple") => {
    if (!syncConfigForm.projectUrl.trim() || !syncConfigForm.publishableKey.trim()) {
      return;
    }

    setIsSyncBusy(true);
    setSyncMode("cloud");
    const nextRuntime = saveSyncRuntimeSnapshot({
      status: "authenticating",
      lastError: undefined,
    });
    setSyncRuntime(nextRuntime);

    try {
      await signInWithSyncOAuth(
        {
          projectUrl: syncConfigForm.projectUrl,
          publishableKey: syncConfigForm.publishableKey,
          tableName: syncConfigForm.tableName,
        },
        provider,
        `${window.location.origin}/settings?tab=sync&sync=callback`
      );
    } catch (error) {
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError: error instanceof Error ? error.message : t("general.error"),
      });
      setSyncRuntime(failedRuntime);
    } finally {
      setIsSyncBusy(false);
    }
  };

  const handleUploadLocalSnapshot = async () => {
    setIsSyncBusy(true);
    const nextRuntime = saveSyncRuntimeSnapshot({
      status: "syncing",
      lastError: undefined,
    });
    setSyncRuntime(nextRuntime);

    try {
      const result = await uploadLocalSnapshot({
        projectUrl: syncConfigForm.projectUrl,
        publishableKey: syncConfigForm.publishableKey,
        tableName: syncConfigForm.tableName,
      });
      const session = await getSyncSession({
        projectUrl: syncConfigForm.projectUrl,
        publishableKey: syncConfigForm.publishableKey,
        tableName: syncConfigForm.tableName,
      });
      await refreshAfterSync(result.uploadedAt, session?.user.email);
    } catch (error) {
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError: error instanceof Error ? error.message : t("general.error"),
      });
      setSyncRuntime(failedRuntime);
    } finally {
      setIsSyncBusy(false);
    }
  };

  const handleMergeSync = async () => {
    setIsSyncBusy(true);
    const nextRuntime = saveSyncRuntimeSnapshot({
      status: "syncing",
      lastError: undefined,
    });
    setSyncRuntime(nextRuntime);

    try {
      const result = await mergeAndUploadSnapshot({
        projectUrl: syncConfigForm.projectUrl,
        publishableKey: syncConfigForm.publishableKey,
        tableName: syncConfigForm.tableName,
      });
      const session = await getSyncSession({
        projectUrl: syncConfigForm.projectUrl,
        publishableKey: syncConfigForm.publishableKey,
        tableName: syncConfigForm.tableName,
      });
      await refreshAfterSync(result.uploadedAt, session?.user.email);
    } catch (error) {
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError: error instanceof Error ? error.message : t("general.error"),
      });
      setSyncRuntime(failedRuntime);
    } finally {
      setIsSyncBusy(false);
    }
  };

  const handleSyncSignOut = async () => {
    if (!syncConfigForm.projectUrl.trim() || !syncConfigForm.publishableKey.trim()) {
      return;
    }

    setIsSyncBusy(true);
    try {
      await signOutFromSync({
        projectUrl: syncConfigForm.projectUrl,
        publishableKey: syncConfigForm.publishableKey,
        tableName: syncConfigForm.tableName,
      });
      clearSyncRuntimeSnapshot();
      setSyncRuntime({ status: "ready" });
      setSyncMode("local");
    } catch (error) {
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError: error instanceof Error ? error.message : t("general.error"),
      });
      setSyncRuntime(failedRuntime);
    } finally {
      setIsSyncBusy(false);
    }
  };

  const handleClearSyncConfig = () => {
    clearSyncProviderConfig();
    clearSyncRuntimeSnapshot();
    setSyncMode("local");
    setSyncConfigForm({
      ...HOSTED_SYNC_CONFIG,
      email: "",
    });
    setSyncRuntime({
      status:
        HOSTED_SYNC_CONFIG.projectUrl && HOSTED_SYNC_CONFIG.publishableKey
          ? "ready"
          : "unconfigured",
    });
  };

  const handleInstallApp = async () => {
    if (!installPromptEvent) {
      return;
    }

    await installPromptEvent.prompt();
    await installPromptEvent.userChoice;
    setInstallPromptEvent(null);
  };

  const tabSectionClass = (tab: SettingsTab) =>
    activeTab === tab ? "" : "hidden";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-3xl font-bold text-gray-800 dark:text-gray-100">
        {t("settings.title")}
      </h1>

      <div className="mb-6 flex gap-2 overflow-x-auto rounded-2xl border border-gray-200 bg-white p-2 dark:border-gray-700 dark:bg-gray-800">
        {SETTINGS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleTabChange(tab.id)}
            className={`min-w-max rounded-xl px-4 py-2 font-sans text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? "bg-goose-500 text-white"
                : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
            }`}
          >
            {tab.label[preferences.uiLanguage]}
          </button>
        ))}
      </div>

      <section className={`${tabSectionClass("about")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {t("settings.versionInfo")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <InfoCard label={t("settings.appVersion")} value={versionInfo.appVersion} />
          <InfoCard
            label={t("settings.environment")}
            value={versionInfo.environment}
          />
          <InfoCard
            label={t("settings.storageMode")}
            value={t(
              `settings.storage${
                versionInfo.storageMode.charAt(0).toUpperCase() +
                versionInfo.storageMode.slice(1)
              }`
            )}
          />
          <InfoCard
            label={t("settings.apiStatus")}
            value={t(
              `settings.api${
                versionInfo.apiStatus.charAt(0).toUpperCase() +
                versionInfo.apiStatus.slice(1)
              }`
            )}
          />
          <InfoCard
            label={t("settings.activeProviderModel")}
            value={
              versionInfo.activeProvider && versionInfo.activeModel
                ? `${versionInfo.activeProvider} / ${versionInfo.activeModel}`
                : "—"
            }
          />
          <InfoCard
            label={t("settings.lastConnectionTest")}
            value={
              versionInfo.lastTestedAt
                ? new Date(versionInfo.lastTestedAt).toLocaleString(
                    preferences.uiLanguage === "zh" ? "zh-CN" : "en-US"
                  )
                : "—"
            }
          />
        </div>
      </section>

      <section className={`${tabSectionClass("api")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
            {t("settings.apiProfiles")}
          </h2>
          <button
            type="button"
            onClick={handleAddProfile}
            className="rounded-lg border border-goose-200 px-3 py-2 text-sm font-sans text-goose-700 transition-colors hover:bg-goose-50 dark:border-goose-700 dark:text-goose-300 dark:hover:bg-goose-900/20"
          >
            {t("settings.addProfile")}
          </button>
        </div>

        <div className="mb-4 grid gap-3 md:grid-cols-2">
          {apiProfiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              onClick={() => handleSelectProfile(profile)}
              className={`rounded-xl border p-4 text-left transition-colors ${
                selectedProfileId === profile.id
                  ? "border-goose-400 bg-goose-50 dark:border-goose-500 dark:bg-goose-900/20"
                  : "border-gray-200 hover:border-goose-200 dark:border-gray-700 dark:hover:border-goose-700"
              }`}
            >
              <div className="mb-1 flex items-center justify-between">
                <div className="font-semibold text-gray-800 dark:text-gray-100">
                  {profile.name}
                </div>
                {profile.isActive && (
                  <span className="rounded-full bg-goose-500 px-2 py-0.5 text-xs font-sans text-white">
                    {t("settings.active")}
                  </span>
                )}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400 font-sans">
                {profile.provider} · {profile.model}
              </div>
              <div className="mt-2 text-xs text-gray-400 dark:text-gray-500 font-sans">
                {profile.lastTestStatus === "success"
                  ? t("settings.apiAvailable")
                  : profile.lastTestStatus === "failed"
                  ? t("settings.apiFailed")
                  : t("settings.apiConfigured")}
              </div>
            </button>
          ))}
        </div>

        {!activeProfile && (
          <div className="mb-4 rounded-xl border border-yellow-200 bg-yellow-50 p-4 text-sm font-sans text-yellow-800 dark:border-yellow-800/30 dark:bg-yellow-900/20 dark:text-yellow-300">
            {t("settings.noActiveProfile")}
          </div>
        )}

        {isApiExpanded && (
          <Modal
            title={t("settings.apiProfiles")}
            onClose={() => setIsApiExpanded(false)}
          >
            <div className="grid gap-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label={t("settings.profileName")}
                  value={profileForm.name}
                  onChange={(value) => handleProfileFieldChange("name", value)}
                />
                <SelectField
                  label={t("settings.provider")}
                  value={profileForm.provider}
                  onChange={(value) =>
                    handleProfileFieldChange("provider", value as LLMConfig["provider"])
                  }
                  options={[
                    { value: "openai", label: "OpenAI" },
                    { value: "claude", label: "Claude (Anthropic)" },
                    { value: "custom", label: "Custom" },
                  ]}
                />
              </div>

              <Field
                label={t("settings.apiKey")}
                type="password"
                value={profileForm.apiKey}
                onChange={(value) => handleProfileFieldChange("apiKey", value)}
              />

              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label={t("settings.endpoint")}
                  value={profileForm.endpoint}
                  onChange={(value) => handleProfileFieldChange("endpoint", value)}
                />
                <Field
                  label={t("settings.model")}
                  value={profileForm.model}
                  onChange={(value) => handleProfileFieldChange("model", value)}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                <Field
                  label={t("settings.maxTokens")}
                  type="number"
                  value={String(profileForm.maxTokens)}
                  onChange={(value) =>
                    handleProfileFieldChange("maxTokens", Number(value) || 4000)
                  }
                />
                <label className="mt-7 flex items-center gap-2 text-sm font-sans text-gray-600 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={profileForm.isActive}
                    onChange={(event) =>
                      handleProfileFieldChange("isActive", event.target.checked)
                    }
                  />
                  {t("settings.active")}
                </label>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleTestProfile}
                  disabled={!profileForm.apiKey || testStatus === "testing"}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  {testStatus === "testing"
                    ? preferences.uiLanguage === "zh"
                      ? "测试中..."
                      : "Testing..."
                    : t("settings.testConnection")}
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveProfile()}
                  className="rounded-lg bg-goose-500 px-4 py-2 text-sm font-sans text-white transition-colors hover:bg-goose-600"
                >
                  {t("settings.saveProfile")}
                </button>
                {profileForm.id !== "new-profile" && (
                  <>
                    {!profileForm.isActive && (
                      <button
                        type="button"
                        onClick={() => void activateApiProfileAction(profileForm.id)}
                        className="rounded-lg border border-goose-200 px-4 py-2 text-sm font-sans text-goose-700 transition-colors hover:bg-goose-50 dark:border-goose-700 dark:text-goose-300 dark:hover:bg-goose-900/20"
                      >
                        {t("settings.activate")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const profile = apiProfiles.find(
                          (item) => item.id === profileForm.id
                        );
                        if (profile) {
                          void handleDeleteProfile(profile);
                        }
                      }}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm font-sans text-red-700 transition-colors hover:bg-red-50 dark:border-red-800/30 dark:text-red-300 dark:hover:bg-red-900/20"
                    >
                      {t("settings.deleteProfile")}
                    </button>
                  </>
                )}
              </div>

              {testStatus === "success" && (
                <div className="text-sm font-sans text-green-600 dark:text-green-400">
                  {t("settings.connectionSuccess")}
                </div>
              )}
              {testStatus === "error" && (
                <div className="text-sm font-sans text-red-600 dark:text-red-400">
                  {t("settings.connectionFailed")}: {testError}
                </div>
              )}
            </div>
          </Modal>
        )}
      </section>

      <section className={`${tabSectionClass("general")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {t("settings.language")}
        </h2>
        <div className="grid gap-6 lg:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-sans text-gray-600 dark:text-gray-300">
              {t("settings.uiLanguage")}
            </label>
            <div className="flex gap-2">
              {(["zh", "en"] as const).map((language) => (
                <button
                  key={language}
                  type="button"
                  onClick={() => setUILanguage(language)}
                  className={`rounded-lg px-4 py-2 text-sm font-sans transition-colors ${
                    preferences.uiLanguage === language
                      ? "bg-goose-500 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
                  }`}
                >
                  {language === "zh" ? "中文" : "English"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <SelectField
              label={t("settings.storyLanguage")}
              value={preferences.storyLanguagePreference}
              onChange={(value) =>
                setStoryLanguagePreference(
                  value as StoryLanguagePreference
                )
              }
              options={STORY_LANGUAGE_OPTIONS.map((option) => ({
                value: option.value,
                label: option.labels[preferences.uiLanguage],
              }))}
            />
            <p className="mt-2 text-xs font-sans text-gray-500 dark:text-gray-400">
              {t("settings.storyLanguageHint")}
            </p>
          </div>

          <SelectField
            label={t("settings.theme")}
            value={preferences.theme}
            onChange={(value) =>
              setTheme(value as typeof preferences.theme)
            }
            options={[
              { value: "system", label: t("settings.themeSystem") },
              { value: "light", label: t("settings.themeLight") },
              { value: "dark", label: t("settings.themeDark") },
            ]}
          />
        </div>
      </section>

      <section className={`${tabSectionClass("general")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {preferences.uiLanguage === "zh" ? "阅读排版" : "Reading Typography"}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Field
            label={preferences.uiLanguage === "zh" ? "正文字体" : "Reading font"}
            value={preferences.readerSettings.font}
            onChange={(value) =>
              setReaderSettings({
                font: value as typeof preferences.readerSettings.font,
              })
            }
          />
          <Field
            label={preferences.uiLanguage === "zh" ? "行距" : "Line height"}
            value={String(preferences.readerSettings.lineHeight)}
            onChange={(value) =>
              setReaderSettings({
                lineHeight:
                  Number(value) as typeof preferences.readerSettings.lineHeight,
              })
            }
          />
          <Field
            label={preferences.uiLanguage === "zh" ? "字距" : "Letter spacing"}
            value={preferences.readerSettings.letterSpacing}
            onChange={(value) =>
              setReaderSettings({
                letterSpacing:
                  value as typeof preferences.readerSettings.letterSpacing,
              })
            }
          />
        </div>
        {preferences.readerSettings.font === "custom" && (
          <div className="mt-4">
            <Field
              label="CSS font-family"
              value={preferences.readerSettings.customFontFamily ?? ""}
              onChange={(value) =>
                setReaderSettings({ customFontFamily: value })
              }
            />
          </div>
        )}
      </section>

      <section className={`${tabSectionClass("narrative")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {t("settings.display")}
        </h2>
        <div className="grid gap-6">
          <div>
            <label className="mb-2 block text-sm font-sans text-gray-600 dark:text-gray-300">
              {t("settings.fontSize")}: {preferences.fontSize}px
            </label>
            <input
              type="range"
              min="12"
              max="24"
              value={preferences.fontSize}
              onChange={(event) => setFontSize(Number(event.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="mb-3 block text-sm font-sans text-gray-600 dark:text-gray-300">
              {t("settings.defaultReadingDepth")}
            </label>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {LAYERS.map((layer) => (
                <button
                  key={layer.level}
                  type="button"
                  onClick={() => setPreferredDepth(layer.level)}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    preferences.preferredDepth === layer.level
                      ? "border-goose-400 bg-goose-50 dark:border-goose-500 dark:bg-goose-900/20"
                      : "border-gray-200 hover:border-goose-200 dark:border-gray-700 dark:hover:border-goose-700"
                  }`}
                >
                  <div className="mb-1 text-sm font-semibold text-gray-800 dark:text-gray-100">
                    {preferences.uiLanguage === "zh"
                      ? layer.displayName.zh
                      : layer.displayName.en}
                  </div>
                  <div className="mb-2 text-xs font-sans text-gray-500 dark:text-gray-400">
                    {layer.code} · {layer.readTimeLabel[preferences.uiLanguage]}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">
                    {layer.description[preferences.uiLanguage]}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-sans text-gray-600 dark:text-gray-300">
              {t("settings.narrativeStyle")}
            </label>
            <NarrativeStyleSelector
              value={preferences.narrativeStylePreference}
              onChange={setNarrativeStylePreference}
              lang={preferences.uiLanguage}
              presets={narrativeStylePresets}
            />
            <div className="mt-4 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
                  {preferences.uiLanguage === "zh"
                    ? "自定义叙事风格"
                    : "Custom Narrative Styles"}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStyleEditorId("new-style");
                      setIsStyleModalOpen(true);
                    }}
                    className="rounded-lg border border-goose-200 px-3 py-1.5 text-sm font-sans text-goose-700 transition-colors hover:bg-goose-50 dark:border-goose-700 dark:text-goose-300 dark:hover:bg-goose-900/20"
                  >
                    {t("settings.addProfile")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsStyleModalOpen(true)}
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                  >
                    {preferences.uiLanguage === "zh" ? "导入 JSON" : "Import JSON"}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {narrativeStylePresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="rounded-xl border border-gray-200 p-3 dark:border-gray-700"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-gray-800 dark:text-gray-100">
                          {preset.name}
                        </div>
                        <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                          {preset.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setStyleEditorId(preset.id);
                          setIsStyleModalOpen(true);
                        }}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                      >
                        {preferences.uiLanguage === "zh" ? "编辑" : "Edit"}
                      </button>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleExportStylePreset(preset)}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                      >
                        {preferences.uiLanguage === "zh"
                          ? "复制 JSON"
                          : "Copy JSON"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          deleteNarrativeStylePresetAction(preset.id)
                        }
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-sans text-red-700 transition-colors hover:bg-red-50 dark:border-red-800/30 dark:text-red-300 dark:hover:bg-red-900/20"
                      >
                        {t("settings.deleteProfile")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {isStyleModalOpen && (
        <Modal
          title={preferences.uiLanguage === "zh" ? "风格编辑器" : "Style Editor"}
          onClose={() => setIsStyleModalOpen(false)}
        >
          <div className="space-y-4">
            <Field
              label={preferences.uiLanguage === "zh" ? "名称" : "Name"}
              value={styleForm.name}
              onChange={(value) =>
                setStyleForm((current) => ({ ...current, name: value }))
              }
            />
            <Field
              label={preferences.uiLanguage === "zh" ? "描述" : "Description"}
              value={styleForm.description}
              onChange={(value) =>
                setStyleForm((current) => ({
                  ...current,
                  description: value,
                }))
              }
            />
            <TextAreaField
              label={
                preferences.uiLanguage === "zh"
                  ? "Prompt 指令"
                  : "Prompt Instruction"
              }
              value={styleForm.promptInstruction}
              onChange={(value) =>
                setStyleForm((current) => ({
                  ...current,
                  promptInstruction: value,
                }))
              }
            />
            <TextAreaField
              label={
                preferences.uiLanguage === "zh"
                  ? "示例语气（每行一条）"
                  : "Style Examples (one per line)"
              }
              value={styleForm.examples}
              onChange={(value) =>
                setStyleForm((current) => ({
                  ...current,
                  examples: value,
                }))
              }
            />
            <button
              type="button"
              onClick={handleSaveStylePreset}
              className="rounded-lg bg-goose-500 px-4 py-2 text-sm font-sans text-white transition-colors hover:bg-goose-600"
            >
              {t("settings.saveStyle")}
            </button>
            <TextAreaField
              label={
                preferences.uiLanguage === "zh"
                  ? "导入风格 JSON"
                  : "Import Style JSON"
              }
              value={styleImportText}
              onChange={setStyleImportText}
            />
            <button
              type="button"
              onClick={handleImportStylePreset}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              {preferences.uiLanguage === "zh"
                ? "预览导入"
                : "Preview Import"}
            </button>
            {styleImportPreview && (
              <div className="rounded-xl border border-goose-200 bg-goose-50 p-4 dark:border-goose-800/40 dark:bg-goose-900/20">
                <div className="font-semibold text-gray-800 dark:text-gray-100">
                  {styleImportPreview.name}
                </div>
                <div className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {styleImportPreview.description}
                </div>
                <div className="mt-2 text-xs font-sans text-gray-500 dark:text-gray-400">
                  {styleImportPreview.promptInstruction.slice(0, 180)}
                  {styleImportPreview.promptInstruction.length > 180 ? "..." : ""} ·{" "}
                  {styleImportPreview.examples.length} examples
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleConfirmImportStylePreset(false)}
                    className="rounded-lg bg-goose-500 px-4 py-2 text-sm font-sans text-white transition-colors hover:bg-goose-600"
                  >
                    {preferences.uiLanguage === "zh" ? "确认导入" : "Confirm Import"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmImportStylePreset(true)}
                    className="rounded-lg border border-goose-200 px-4 py-2 text-sm font-sans text-goose-700 transition-colors hover:bg-goose-50 dark:border-goose-700 dark:text-goose-300 dark:hover:bg-goose-900/20"
                  >
                    {preferences.uiLanguage === "zh" ? "导入后编辑" : "Import and Edit"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      <section className={`${tabSectionClass("general")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {preferences.uiLanguage === "zh"
            ? "深度探索"
            : "Deep Exploration"}
        </h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
              <input
                type="checkbox"
                checked={preferences.deepExploration.lowCostMode}
                onChange={(event) =>
                  setDeepExplorationPreferences({
                    lowCostMode: event.target.checked,
                  })
                }
                className="mt-1"
              />
              <div>
                <div className="font-semibold text-gray-800 dark:text-gray-100">
                  {preferences.uiLanguage === "zh"
                    ? "低成本模式"
                    : "Low-cost mode"}
                </div>
                <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {preferences.uiLanguage === "zh"
                    ? "先生成大纲或分支地图，再决定逐步展开哪一部分。"
                    : "Generate the outline or branch map first, then decide what to expand step by step."}
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
              <input
                type="checkbox"
                checked={preferences.deepExploration.autoContinue}
                onChange={(event) =>
                  setDeepExplorationPreferences({
                    autoContinue: event.target.checked,
                  })
                }
                className="mt-1"
              />
              <div>
                <div className="font-semibold text-gray-800 dark:text-gray-100">
                  {preferences.uiLanguage === "zh"
                    ? "自动续写 Gaggle"
                    : "Auto-continue Gaggle"}
                </div>
                <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {preferences.uiLanguage === "zh"
                    ? "生成大纲后按章节连续推进，直到你主动暂停。"
                    : "After the outline, keep moving chapter by chapter until you pause it."}
                </div>
              </div>
            </label>
          </div>

          <div className="grid gap-4">
            <Field
              label={
                preferences.uiLanguage === "zh"
                  ? "单次深度生成 Token 上限"
                  : "Per deep-step token cap"
              }
              value={String(preferences.deepExploration.maxTokensPerRequest)}
              onChange={(value) =>
                setDeepExplorationPreferences({
                  maxTokensPerRequest: Number(value) || 2200,
                })
              }
              type="number"
            />
            <Field
              label={
                preferences.uiLanguage === "zh"
                  ? "每日提醒阈值"
                  : "Daily reminder threshold"
              }
              value={String(preferences.deepExploration.dailyTokenWarning)}
              onChange={(value) =>
                setDeepExplorationPreferences({
                  dailyTokenWarning: Number(value) || 12000,
                })
              }
              type="number"
            />
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm font-sans text-gray-600 dark:border-gray-700 dark:bg-gray-900/30 dark:text-gray-300">
              {preferences.uiLanguage === "zh"
                ? "Reader 会在进入 Gaggle / V-Formation 前展示预计 token，并支持继续、暂停与分章节 / 分支推进。"
                : "Reader shows the estimated token cost before entering Gaggle or V-Formation, then lets you continue, pause, and deepen chapter by chapter or branch by branch."}
            </div>
          </div>
        </div>
      </section>

      <section className={`${tabSectionClass("api")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {t("settings.tokenUsage")}
        </h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <MetricCard
            label={t("settings.currentRequest")}
            primaryValue={
              tokenSummary.currentRequest
                ? tokenSummary.currentRequest.totalTokens.toLocaleString()
                : "0"
            }
            secondaryValue="tokens"
          />
          <MetricCard
            label={t("settings.today")}
            primaryValue={tokenSummary.today.totalTokens.toLocaleString()}
            secondaryValue={`$${tokenSummary.today.estimatedCost.toFixed(4)}`}
          />
          <MetricCard
            label={t("settings.thisMonth")}
            primaryValue={tokenSummary.month.totalTokens.toLocaleString()}
            secondaryValue={`$${tokenSummary.month.estimatedCost.toFixed(4)}`}
          />
          <MetricCard
            label={t("settings.total")}
            primaryValue={tokenSummary.total.totalTokens.toLocaleString()}
            secondaryValue={`$${tokenSummary.total.estimatedCost.toFixed(4)}`}
          />
          <MetricCard
            label={
              preferences.uiLanguage === "zh" ? "深度模式" : "Deep mode"
            }
            primaryValue={tokenSummary.deepMode.totalTokens.toLocaleString()}
            secondaryValue={`$${tokenSummary.deepMode.estimatedCost.toFixed(4)}`}
          />
        </div>
      </section>

      <section className={`${tabSectionClass("sync")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
              Export Pro
            </h2>
            <p className="mt-2 max-w-2xl text-sm font-sans text-gray-500 dark:text-gray-400">
              {preferences.uiLanguage === "zh"
                ? "把收藏、标签、学习路径或最近日记整理成长期可读的合集。EPUB 适合通用阅读器，Kindle 请选择 Kindle 友好 EPUB；原生 MOBI 仍保留给未来的服务端转换。"
                : "Package favorites, tags, learning paths, or recent journal entries into long-form collections. EPUB works well for general readers, while Kindle-friendly EPUB is the current Kindle path. Native MOBI remains a future server-side conversion step."}
            </p>
          </div>
          <span className="rounded-full bg-goose-50 px-3 py-1 text-xs font-sans font-semibold text-goose-700 dark:bg-goose-900/20 dark:text-goose-300">
            v0.6.0
          </span>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
          <div className="space-y-5">
            <div>
              <div className="mb-3 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
                {preferences.uiLanguage === "zh" ? "导出范围" : "Export scope"}
              </div>
              <div className="flex flex-wrap gap-2">
                {([
                  [
                    "favorites",
                    preferences.uiLanguage === "zh" ? "收藏夹" : "Favorites",
                  ],
                  ["tag", preferences.uiLanguage === "zh" ? "标签" : "Tag"],
                  [
                    "learning-path",
                    preferences.uiLanguage === "zh"
                      ? "学习路径"
                      : "Learning Path",
                  ],
                  [
                    "journal",
                    preferences.uiLanguage === "zh"
                      ? "最近日记"
                      : "Recent Journal",
                  ],
                ] as const).map(([scope, label]) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => setBatchExportScope(scope)}
                    className={`rounded-full px-4 py-2 text-sm font-sans transition-colors ${
                      batchExportScope === scope
                        ? "bg-goose-500 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {batchExportScope === "tag" && (
              <SelectField
                label={preferences.uiLanguage === "zh" ? "选择标签" : "Select a tag"}
                value={batchExportTag}
                onChange={setBatchExportTag}
                options={[
                  {
                    value: "",
                    label:
                      preferences.uiLanguage === "zh"
                        ? "请选择一个标签"
                        : "Choose a tag",
                  },
                  ...allExportTags.map((tag) => ({ value: tag, label: `#${tag}` })),
                ]}
              />
            )}

            {batchExportScope === "learning-path" && (
              <SelectField
                label={
                  preferences.uiLanguage === "zh"
                    ? "选择学习路径"
                    : "Select a learning path"
                }
                value={batchExportPathId}
                onChange={setBatchExportPathId}
                options={[
                  {
                    value: "",
                    label:
                      preferences.uiLanguage === "zh"
                        ? "请选择一条路径"
                        : "Choose a path",
                  },
                  ...learningPaths.map((path) => ({
                    value: path.id,
                    label: `${path.goal} (${path.steps.length})`,
                  })),
                ]}
              />
            )}

            {batchExportScope === "journal" && (
              <Field
                label={
                  preferences.uiLanguage === "zh"
                    ? "最近多少天"
                    : "Number of recent days"
                }
                value={String(journalWindowDays)}
                onChange={(value) =>
                  setJournalWindowDays(Math.max(1, Number(value) || 7))
                }
                type="number"
              />
            )}

            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/30">
              <div className="mb-2 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
                {batchExportCollection.title}
              </div>
              <div className="text-sm font-sans text-gray-500 dark:text-gray-400">
                {batchExportCollection.description}
              </div>
              {batchExportCollection.learningPath && (
                <div className="mt-3 text-xs font-sans text-gray-500 dark:text-gray-400">
                  {preferences.uiLanguage === "zh"
                    ? `已连接 ${batchExportCollection.learningPath.steps.length} 个学习节点`
                    : `${batchExportCollection.learningPath.steps.length} learning steps linked`}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <div className="mb-3 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
                {preferences.uiLanguage === "zh" ? "预估格式" : "Preview format"}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {([
                  ["markdown", "Markdown"],
                  ["epub", "EPUB"],
                  [
                    "kindle-epub",
                    preferences.uiLanguage === "zh"
                      ? "Kindle 友好 EPUB"
                      : "Kindle-friendly EPUB",
                  ],
                  ["pdf", "PDF"],
                ] as const).map(([format, label]) => (
                  <button
                    key={format}
                    type="button"
                    onClick={() => setBatchExportFormat(format)}
                    className={`rounded-xl border px-4 py-3 text-left text-sm font-sans transition-colors ${
                      batchExportFormat === format
                        ? "border-goose-400 bg-goose-50 text-goose-700 dark:border-goose-500 dark:bg-goose-900/20 dark:text-goose-300"
                        : "border-gray-200 text-gray-700 hover:border-goose-200 dark:border-gray-700 dark:text-gray-200 dark:hover:border-goose-700"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <MetricCard
                label={preferences.uiLanguage === "zh" ? "故事数量" : "Stories"}
                primaryValue={String(batchExportPreview.storyCount)}
              />
              <MetricCard
                label={
                  preferences.uiLanguage === "zh"
                    ? "预计文件大小"
                    : "Estimated size"
                }
                primaryValue={batchExportPreview.estimatedLabel}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => void handleBatchExport("markdown")}
                disabled={isBatchExporting}
                className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                Markdown
              </button>
              <button
                type="button"
                onClick={() => void handleBatchExport("epub")}
                disabled={isBatchExporting}
                className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                EPUB
              </button>
              <button
                type="button"
                onClick={() => void handleBatchExport("kindle-epub")}
                disabled={isBatchExporting}
                className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                {preferences.uiLanguage === "zh"
                  ? "Kindle 友好 EPUB"
                  : "Kindle-friendly EPUB"}
              </button>
              <button
                type="button"
                onClick={() => void handleBatchExport("pdf")}
                disabled={isBatchExporting}
                className="rounded-xl bg-goose-500 px-4 py-3 text-sm font-sans text-white transition-colors hover:bg-goose-600 disabled:opacity-50"
              >
                PDF
              </button>
            </div>

            {batchExportMessage && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-sans text-gray-600 dark:border-gray-700 dark:bg-gray-900/30 dark:text-gray-300">
                {batchExportMessage}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className={`${tabSectionClass("sync")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
              Cloud Sync & Offline
            </h2>
            <p className="mt-2 max-w-2xl text-sm font-sans text-gray-500 dark:text-gray-400">
              {preferences.uiLanguage === "zh"
                ? "把 Goose Book 安装到桌面或主屏，离线时继续阅读本地历史；联网后可登录官方同步服务，在设备之间恢复设置、历史、收藏、日记、知识图谱和自定义风格。"
                : "Install Goose Book on desktop or mobile, keep reading local history while offline, and sign in to the hosted sync service to restore settings, history, favorites, journal entries, knowledge graphs, and custom styles across devices."}
            </p>
          </div>
          <span className="rounded-full bg-goose-50 px-3 py-1 text-xs font-sans font-semibold text-goose-700 dark:bg-goose-900/20 dark:text-goose-300">
            v0.8.0
          </span>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-900/30">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-semibold text-gray-800 dark:text-gray-100">
                  {preferences.uiLanguage === "zh"
                    ? "PWA 安装与离线"
                    : "PWA install & offline"}
                </div>
                <div className="mt-1 text-sm font-sans text-gray-500 dark:text-gray-400">
                  {preferences.uiLanguage === "zh"
                    ? "静态资源会缓存到本地，离线时可继续打开已读故事。"
                    : "Static assets are cached locally so previously opened stories remain readable offline."}
                </div>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-sans font-semibold ${
                  isOffline
                    ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200"
                    : "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200"
                }`}
              >
                {isOffline
                  ? preferences.uiLanguage === "zh"
                    ? "离线"
                    : "Offline"
                  : preferences.uiLanguage === "zh"
                    ? "在线"
                    : "Online"}
              </span>
            </div>

            <div className="space-y-3 text-sm font-sans text-gray-600 dark:text-gray-300">
              <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
                {isStandalone
                  ? preferences.uiLanguage === "zh"
                    ? "已作为独立应用安装。"
                    : "Installed as a standalone app."
                  : installPromptEvent
                    ? preferences.uiLanguage === "zh"
                      ? "当前浏览器已满足安装条件，可以直接安装。"
                      : "This browser is installable right now."
                    : preferences.uiLanguage === "zh"
                      ? "如果浏览器没有显示安装按钮，也可以通过浏览器菜单“添加到主屏幕”。"
                      : 'If the browser does not show an install button, use "Add to Home Screen" from the browser menu.'}
              </div>
              <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
                {preferences.uiLanguage === "zh"
                  ? "离线时不会发起新的故事生成，请先阅读已缓存故事，恢复网络后再继续探索与同步。"
                  : "New story generation is paused while offline. Read cached stories first, then continue exploring and syncing after the network returns."}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleInstallApp()}
                disabled={!installPromptEvent || isStandalone}
                className="rounded-lg bg-goose-500 px-4 py-2 text-sm font-sans text-white transition-colors hover:bg-goose-600 disabled:opacity-50"
              >
                {isStandalone
                  ? preferences.uiLanguage === "zh"
                    ? "已安装"
                    : "Installed"
                  : preferences.uiLanguage === "zh"
                    ? "安装 Goose Book"
                    : "Install Goose Book"}
              </button>
              <a
                href="/offline"
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                {preferences.uiLanguage === "zh"
                  ? "查看离线页"
                  : "Open offline page"}
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-900/30">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-semibold text-gray-800 dark:text-gray-100">
                  {preferences.uiLanguage === "zh"
                    ? "Goose Book 云同步"
                    : "Goose Book cloud sync"}
                </div>
                <div className="mt-1 text-sm font-sans text-gray-500 dark:text-gray-400">
                  {preferences.uiLanguage === "zh"
                    ? "你可以只把数据保留在本地，也可以登录 Goose Book 的同步服务，让故事、进度、收藏和设置在设备间恢复。无需填写后端配置。"
                    : "Keep everything local, or sign in to the Goose Book sync service to restore stories, progress, favorites, and settings across devices. No backend configuration is required."}
                </div>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-sans font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                {syncStatusLabel}
              </span>
            </div>

            <div className="grid gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSyncMode("local")}
                  className={`rounded-2xl border p-4 text-left transition-colors ${
                    preferences.syncMode === "local"
                      ? "border-goose-400 bg-goose-50 text-goose-800 dark:border-goose-500 dark:bg-goose-900/20 dark:text-goose-200"
                      : "border-gray-200 bg-white text-gray-700 hover:border-goose-200 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  }`}
                >
                  <div className="font-semibold">
                    {preferences.uiLanguage === "zh"
                      ? "仅保留在本地"
                      : "Local only"}
                  </div>
                  <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {preferences.uiLanguage === "zh"
                      ? "不登录，不上传，数据只留在当前浏览器。"
                      : "No sign-in, no upload, data stays in this browser."}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setSyncMode("cloud")}
                  className={`rounded-2xl border p-4 text-left transition-colors ${
                    preferences.syncMode === "cloud"
                      ? "border-goose-400 bg-goose-50 text-goose-800 dark:border-goose-500 dark:bg-goose-900/20 dark:text-goose-200"
                      : "border-gray-200 bg-white text-gray-700 hover:border-goose-200 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  }`}
                >
                  <div className="font-semibold">
                    {preferences.uiLanguage === "zh"
                      ? "登录云同步"
                      : "Cloud sync"}
                  </div>
                  <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {preferences.uiLanguage === "zh"
                      ? "登录后以云端为权威，本地保留缓存。"
                      : "After sign-in, cloud becomes authoritative and this device keeps a local cache."}
                  </div>
                </button>
              </div>

              {!hasSyncConfig && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-sans text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">
                  {preferences.uiLanguage === "zh"
                    ? "云同步服务尚未在部署环境中配置。"
                    : "Cloud sync is not configured in this deployment environment."}
                </div>
              )}

              {preferences.syncMode === "cloud" && (
              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label={
                    preferences.uiLanguage === "zh"
                      ? "登录邮箱"
                      : "Sign-in email"
                  }
                  value={syncConfigForm.email}
                  onChange={(value) =>
                    setSyncConfigForm((current) => ({
                      ...current,
                      email: value,
                    }))
                  }
                  type="email"
                />
              </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <InfoCard
                  label={preferences.uiLanguage === "zh" ? "当前用户" : "Current user"}
                  value={syncRuntime.userEmail ?? "—"}
                />
                <InfoCard
                  label={
                    preferences.uiLanguage === "zh"
                      ? "最近同步时间"
                      : "Last sync"
                  }
                  value={
                    syncRuntime.lastSyncedAt
                      ? new Date(syncRuntime.lastSyncedAt).toLocaleString(
                          preferences.uiLanguage === "zh" ? "zh-CN" : "en-US"
                        )
                      : "—"
                  }
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void handleOAuthSyncSignIn("google")}
                  disabled={
                    preferences.syncMode !== "cloud" || !hasSyncConfig || isSyncBusy
                  }
                  className="rounded-lg bg-goose-500 px-4 py-2 text-sm font-sans text-white transition-colors hover:bg-goose-600 disabled:opacity-50"
                >
                  {preferences.uiLanguage === "zh" ? "使用 Google 登录" : "Sign in with Google"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleOAuthSyncSignIn("apple")}
                  disabled={
                    preferences.syncMode !== "cloud" || !hasSyncConfig || isSyncBusy
                  }
                  className="rounded-lg border border-goose-200 px-4 py-2 text-sm font-sans text-goose-700 transition-colors hover:bg-goose-50 disabled:opacity-50 dark:border-goose-700 dark:text-goose-300 dark:hover:bg-goose-900/20"
                >
                  {preferences.uiLanguage === "zh" ? "使用 Apple 登录" : "Sign in with Apple"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleRequestMagicLink()}
                  disabled={
                    preferences.syncMode !== "cloud" ||
                    !hasSyncConfig ||
                    !syncConfigForm.email.trim() ||
                    isSyncBusy
                  }
                  className="rounded-lg border border-goose-200 px-4 py-2 text-sm font-sans text-goose-700 transition-colors hover:bg-goose-50 disabled:opacity-50 dark:border-goose-700 dark:text-goose-300 dark:hover:bg-goose-900/20"
                >
                  {preferences.uiLanguage === "zh"
                    ? "发送 Magic Link"
                    : "Send magic link"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleSyncSignOut()}
                  disabled={!canRunCloudSync || isSyncBusy}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  {preferences.uiLanguage === "zh" ? "退出登录" : "Sign out"}
                </button>
                <button
                  type="button"
                  onClick={handleClearSyncConfig}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-sans text-red-700 transition-colors hover:bg-red-50 dark:border-red-800/30 dark:text-red-300 dark:hover:bg-red-900/20"
                >
                  {preferences.uiLanguage === "zh" ? "重置登录态" : "Reset session"}
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => void handleMergeSync()}
                  disabled={!canRunCloudSync || isSyncBusy}
                  className="rounded-xl bg-goose-500 px-4 py-3 text-sm font-sans text-white transition-colors hover:bg-goose-600 disabled:opacity-50"
                >
                  {preferences.uiLanguage === "zh"
                    ? "立即同步"
                    : "Sync now"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleUploadLocalSnapshot()}
                  disabled={!canRunCloudSync || isSyncBusy}
                  className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  {preferences.uiLanguage === "zh"
                    ? "用本机数据覆盖云端"
                    : "Replace cloud with this device"}
                </button>
              </div>

              {syncRuntime.lastError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-sans text-red-700 dark:border-red-800/30 dark:bg-red-900/20 dark:text-red-300">
                  {syncRuntime.lastError}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className={`${tabSectionClass("reading")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {t("settings.interestProfile")}
        </h2>
        {interestProfile.topTags.length > 0 ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <div className="mb-2 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
                Tags
              </div>
              <div className="flex flex-wrap gap-2">
                {interestProfile.topTags.map((tag) => (
                  <span
                    key={tag.label}
                    className="rounded-full bg-goose-50 px-3 py-1 text-sm font-sans text-goose-700 dark:bg-goose-900/20 dark:text-goose-300"
                  >
                    {tag.label} · {tag.count}
                  </span>
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <InfoList
                label="Layers"
                values={interestProfile.topLayers.map(
                  (item) => `${LAYERS[item.level - 1]?.code ?? item.level} · ${item.count}`
                )}
              />
              <InfoList
                label="Styles"
                values={interestProfile.topNarrativeStyles.map(
                  (item) => `${item.style} · ${item.count}`
                )}
              />
              <InfoList
                label="Languages"
                values={interestProfile.topStoryLanguages.map(
                  (item) => `${item.language} · ${item.count}`
                )}
              />
              <InfoList
                label={t("settings.recentInterestShift")}
                values={interestProfile.recentInterestShift}
              />
            </div>
          </div>
        ) : (
          <div className="text-sm font-sans text-gray-500 dark:text-gray-400">
            {t("settings.noInterestData")}
          </div>
        )}
      </section>

      <section className={`${tabSectionClass("reading")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {t("settings.feedbackStats")}
        </h2>
        <div className="flex flex-wrap gap-2">
          {Array.from(feedbackCounts.entries()).map(([kind, count]) => (
            <span
              key={kind}
              className="rounded-full border border-gray-200 px-3 py-1 text-sm font-sans text-gray-600 dark:border-gray-600 dark:text-gray-200"
            >
              {kind} · {count}
            </span>
          ))}
          {feedbackCounts.size === 0 && (
            <span className="text-sm font-sans text-gray-500 dark:text-gray-400">
              {t("settings.noInterestData")}
            </span>
          )}
        </div>
      </section>

      <section className={`${tabSectionClass("sync")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {t("settings.backupRestore")}
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="rounded-lg bg-goose-500 px-4 py-2 text-sm font-sans text-white transition-colors hover:bg-goose-600"
          >
            {t("settings.exportBackup")}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            {t("settings.importBackup")}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportBackup}
            className="hidden"
          />
        </div>

        {backupPreview && (
          <div className="mt-4 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
            <div className="mb-3 text-sm font-semibold text-gray-800 dark:text-gray-100">
              {t("settings.restorePreview")}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <InfoCard
                label={t("settings.restoreStories")}
                value={String(backupPreview.appData.stories.length)}
              />
              <InfoCard
                label={t("settings.restoreHistory")}
                value={String(backupPreview.appData.history.length)}
              />
              <InfoCard
                label={t("settings.restoreTokenUsage")}
                value={String(backupPreview.appData.tokenUsage.length)}
              />
              <InfoCard
                label={t("settings.restoreProfiles")}
                value={String(backupPreview.settings.apiProfiles.length)}
              />
              <InfoCard
                label={t("settings.restorePreferences")}
                value={String(
                  Object.keys(backupPreview.settings.preferences).length
                )}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <label className="text-sm font-sans text-gray-600 dark:text-gray-300">
                {t("settings.restoreMode")}
              </label>
              <div className="flex gap-2">
                {(["merge", "overwrite"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setRestoreMode(mode)}
                    className={`rounded-lg px-3 py-2 text-sm font-sans transition-colors ${
                      restoreMode === mode
                        ? "bg-goose-500 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
                    }`}
                  >
                    {mode === "merge"
                      ? t("settings.restoreMerge")
                      : t("settings.restoreOverwrite")}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleRestoreBackup}
                className="rounded-lg border border-goose-200 px-4 py-2 text-sm font-sans text-goose-700 transition-colors hover:bg-goose-50 dark:border-goose-700 dark:text-goose-300 dark:hover:bg-goose-900/20"
              >
                {t("general.confirm")}
              </button>
            </div>
          </div>
        )}

        {restoreMessage && (
          <div className="mt-3 text-sm font-sans text-gray-600 dark:text-gray-300">
            {restoreMessage}
          </div>
        )}
      </section>

      <section className={`${tabSectionClass("about")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {preferences.uiLanguage === "zh" ? "统计" : "Statistics"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label={preferences.uiLanguage === "zh" ? "总故事数" : "Total Stories"}
            primaryValue={String(preferences.totalStoriesRead)}
          />
          <MetricCard
            label={preferences.uiLanguage === "zh" ? "收藏数" : "Favorites"}
            primaryValue={String(favorites.length)}
          />
          <MetricCard
            label={preferences.uiLanguage === "zh" ? "历史记录" : "History"}
            primaryValue={String(history.length)}
          />
          <MetricCard
            label={
              preferences.uiLanguage === "zh" ? "当前故事语言偏好" : "Current Story Language"
            }
            primaryValue={getStoryLanguageLabel(
              preferences.storyLanguagePreference,
              preferences.uiLanguage
            )}
          />
        </div>
      </section>

      <section className={`${tabSectionClass("reading")} mb-10 grid gap-6 xl:grid-cols-2`}>
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
              {t("settings.history")}
            </h2>
            <div className="flex items-center gap-2 text-sm font-sans text-gray-500 dark:text-gray-400">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={clearTokensAlongsideHistory}
                  onChange={(event) =>
                    setClearTokensAlongsideHistory(event.target.checked)
                  }
                />
                {preferences.uiLanguage === "zh"
                  ? "同时清空 Token 记录"
                  : "Also clear token records"}
              </label>
              <button
                type="button"
                onClick={handleClearHistory}
                className="rounded-lg border border-red-200 px-3 py-2 text-red-700 transition-colors hover:bg-red-50 dark:border-red-800/30 dark:text-red-300 dark:hover:bg-red-900/20"
              >
                {preferences.uiLanguage === "zh" ? "清空历史" : "Clear"}
              </button>
            </div>
          </div>
          <div className="space-y-3">
            {historyItems.map((entry) => (
              <a
                key={entry.storyId}
                href={`/reader?id=${entry.storyId}`}
                className="block rounded-xl border border-gray-200 p-4 transition-colors hover:border-goose-200 dark:border-gray-700 dark:hover:border-goose-700"
              >
                <div className="font-semibold text-gray-800 dark:text-gray-100">
                  {entry.title}
                </div>
                <div className="mt-1 text-xs font-sans text-gray-500 dark:text-gray-400">
                  {new Date(entry.visitedAt).toLocaleDateString(
                    preferences.uiLanguage === "zh" ? "zh-CN" : "en-US"
                  )}
                </div>
              </a>
            ))}
          </div>
          {history.length > visibleHistoryCount && (
            <button
              type="button"
              onClick={() => setVisibleHistoryCount((count) => count + 20)}
              className="mt-4 rounded-lg border border-gray-200 px-4 py-2 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              {preferences.uiLanguage === "zh" ? "加载更多" : "Load more"}
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
          <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
            {t("settings.favorites")}
          </h2>
          <div className="space-y-3">
            {favoriteItems.map((story) => (
              <a
                key={story.id}
                href={`/reader?id=${story.id}`}
                className="block rounded-xl border border-gray-200 p-4 transition-colors hover:border-goose-200 dark:border-gray-700 dark:hover:border-goose-700"
              >
                <div className="font-semibold text-gray-800 dark:text-gray-100">
                  {story.title}
                </div>
                <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {story.topic}
                </div>
              </a>
            ))}
          </div>
          {favorites.length > visibleFavoritesCount && (
            <button
              type="button"
              onClick={() => setVisibleFavoritesCount((count) => count + 12)}
              className="mt-4 rounded-lg border border-gray-200 px-4 py-2 text-sm font-sans text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              {preferences.uiLanguage === "zh" ? "加载更多" : "Load more"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-700/40">
      <div className="mb-1 text-sm font-sans text-gray-500 dark:text-gray-400">
        {label}
      </div>
      <div className="break-words text-base font-semibold text-gray-800 dark:text-gray-100">
        {value}
      </div>
    </div>
  );
}

function Modal({
  children,
  onClose,
  title,
}: {
  children: React.ReactNode;
  onClose: () => void;
  title: string;
}) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 px-4 py-8 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-800">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-gray-200 px-3 py-1 text-sm font-sans text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function InfoList({ label, values }: { label: string; values: string[] }) {
  return (
    <div>
      <div className="mb-2 text-sm font-sans font-semibold text-gray-700 dark:text-gray-200">
        {label}
      </div>
      <div className="flex flex-wrap gap-2">
        {values.length > 0 ? (
          values.map((value) => (
            <span
              key={value}
              className="rounded-full border border-gray-200 px-3 py-1 text-xs font-sans text-gray-600 dark:border-gray-600 dark:text-gray-200"
            >
              {value}
            </span>
          ))
        ) : (
          <span className="text-xs font-sans text-gray-500 dark:text-gray-400">
            —
          </span>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  label,
  primaryValue,
  secondaryValue,
}: {
  label: string;
  primaryValue: string;
  secondaryValue?: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-700/40">
      <div className="mb-1 text-sm font-sans text-gray-500 dark:text-gray-400">
        {label}
      </div>
      <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">
        {primaryValue}
      </div>
      {secondaryValue && (
        <div className="mt-1 text-sm font-sans text-gray-500 dark:text-gray-400">
          {secondaryValue}
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  onChange,
  type = "text",
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  type?: React.HTMLInputTypeAttribute;
  value: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-sans text-gray-600 dark:text-gray-300">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-sans text-gray-800 focus:border-goose-400 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
      />
    </label>
  );
}

function SelectField({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-sans text-gray-600 dark:text-gray-300">
        {label}
      </span>
      <span className="relative block">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full appearance-none rounded-full border border-[#E8DED8] bg-[#FBF8F4] py-2.5 pl-4 pr-10 text-sm font-sans font-semibold text-[#2F2B28] shadow-[0_10px_24px_rgba(47,43,40,0.05)] outline-none transition-colors focus:border-[#FBB929] focus:bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-goose-500"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-1/2 h-2 w-2 -translate-y-2/3 rotate-45 border-b-2 border-r-2 border-[#7D746D] dark:border-gray-400"
        />
      </span>
    </label>
  );
}

function TextAreaField({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-sans text-gray-600 dark:text-gray-300">
        {label}
      </span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={5}
        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-sans text-gray-800 focus:border-goose-400 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
      />
    </label>
  );
}
