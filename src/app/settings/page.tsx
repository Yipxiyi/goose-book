"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NarrativeStyleSelector } from "@/components/shared/NarrativeStyleSelector";
import { AnimatedValue } from "@/components/shared/AnimatedValue";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  APP_ENVIRONMENT,
  APP_VERSION,
  LAYERS,
  NARRATIVE_STYLES,
  STORY_LANGUAGE_OPTIONS,
  getStoryLanguageLabel,
} from "@/constants";
import {
  ExportService,
  TOKEN_USAGE_UPDATED_EVENT,
  type ExportCollection,
  formatFileSize,
  summarizeInterestProfile,
  summarizeTokenUsage,
} from "@/lib/services";
import {
  exportAppData,
  getAllTokenUsage,
  importAppData,
} from "@/lib/storage";
import {
  exportSettingsSnapshot,
  importSettingsSnapshot,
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
  SystemNarrativeStyle,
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

const SETTINGS_TABS: Array<{
  id: SettingsTab;
  label: { zh: string; en: string };
}> = [
  { id: "general", label: { zh: "通用", en: "General" } },
  { id: "api", label: { zh: "API", en: "API" } },
  { id: "reading", label: { zh: "阅读", en: "Reading" } },
  { id: "narrative", label: { zh: "叙事风格", en: "Narrative" } },
  { id: "sync", label: { zh: "导出与备份", en: "Export & Backup" } },
  { id: "about", label: { zh: "关于", en: "About" } },
];

const FONT_SIZE_OPTIONS = [
  { value: 14, label: { zh: "小", en: "Small" } },
  { value: 16, label: { zh: "标准", en: "Standard" } },
  { value: 18, label: { zh: "舒适", en: "Comfort" } },
  { value: 20, label: { zh: "大", en: "Large" } },
  { value: 22, label: { zh: "特大", en: "XL" } },
] as const;

const NARRATIVE_STYLE_EXAMPLES: Record<
  SystemNarrativeStyle,
  { zh: string; en: string }
> = {
  story: {
    zh: "小女孩把耳朵贴在旧收音机上，第一次听见来自宇宙深处的微弱电流声。她还不知道，那一点杂音背后藏着一整套关于星光和时间的秘密。",
    en: "A child pressed her ear to an old radio and heard a faint hiss from deep space. She did not know yet that the noise carried a secret about starlight and time.",
  },
  detective: {
    zh: "线索一：杯子没有变重。线索二：冰块却让水位上升了。真正的答案，藏在浮力和密度共同制造的那场小骗局里。",
    en: "Clue one: the cup did not become heavier. Clue two: the ice still raised the waterline. The answer hides inside a small trick staged by buoyancy and density.",
  },
  timeTravel: {
    zh: "让我们把钟拨回那个实验室还闻得到煤气灯味道的夜晚。一个看似普通的读数，正在把人类对光的理解推向另一个时代。",
    en: "Let us turn the clock back to a lab still smelling of gaslight. One ordinary-looking reading was about to push humanity's understanding of light into another era.",
  },
  conversation: {
    zh: "“为什么云不会掉下来？”孩子问。老师没有急着回答，只把一杯热水放到窗边：“先看这团白雾，它正在替天空说话。”",
    en: "\"Why don't clouds fall?\" the child asked. The teacher placed a cup of hot water near the window: \"Watch this mist first. It is speaking for the sky.\"",
  },
  experiment: {
    zh: "拿一张纸、一支笔和一杯水。我们不先背结论，而是让纸张弯曲、光线偏折，再从你亲眼看到的现象里长出答案。",
    en: "Take a sheet of paper, a pen, and a glass of water. We will not memorize the answer first; we will let the phenomenon reveal it.",
  },
  poetic: {
    zh: "潮汐像海洋的呼吸。月亮并不拉起整片海，而是在地球的身体两侧，轻轻按出两枚看不见的鼓点。",
    en: "The tide is the ocean breathing. The moon does not lift the whole sea; it presses two invisible beats into Earth's body.",
  },
  dictionary: {
    zh: "核心概念：熵。你可以把它理解为系统可能状态的数量。状态越多，越难回到某个精确排列，熵通常也越高。",
    en: "Core concept: entropy. Think of it as the number of possible states in a system. More possible states usually mean higher entropy.",
  },
  casual: {
    zh: "简单说，咖啡因像是抢了困意的停车位。困意分子来了以后发现没地方停，只好先在门口绕圈。",
    en: "Put simply, caffeine steals sleepiness's parking spot. When the sleepy molecule arrives, it has nowhere to park and has to circle the block.",
  },
};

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
    setDailyCuriosityAutoRefresh,
    setFontSize,
    setNarrativeStylePreference,
    setPreferredDepth,
    setReaderSettings,
    setStoryLanguagePreference,
    setTheme,
    setUILanguage,
    storageMode,
    testApiProfileAction,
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

  const [isApiExpanded, setIsApiExpanded] = useState(false);
  const [apiPanelInitialized, setApiPanelInitialized] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    apiProfiles[0]?.id ?? "new-profile"
  );
  const [pendingProfileDelete, setPendingProfileDelete] =
    useState<ApiProfile | null>(null);
  const [profileForm, setProfileForm] = useState<ProfileFormState>(
    EMPTY_PROFILE_FORM
  );
  const [testStatus, setTestStatus] = useState<"idle" | "testing" | "success" | "error">(
    "idle"
  );
  const [testError, setTestError] = useState("");
  const [apiHealthChecking, setApiHealthChecking] = useState(false);
  const [tokenRecords, setTokenRecords] = useState<TokenUsageRecord[]>([]);
  const [backupPreview, setBackupPreview] = useState<BackupPayload | null>(null);
  const [restoreMode, setRestoreMode] = useState<"merge" | "overwrite">("merge");
  const [restoreMessage, setRestoreMessage] = useState("");
  const [batchExportScope, setBatchExportScope] =
    useState<BatchExportScope>("favorites");
  const [batchExportTag, setBatchExportTag] = useState("");
  const [batchExportPathId, setBatchExportPathId] = useState("");
  const [journalWindowDays, setJournalWindowDays] = useState(7);
  const [batchExportFormat, setBatchExportFormat] =
    useState<ExportConfig["format"]>("markdown");
  const [batchExportMessage, setBatchExportMessage] = useState("");
  const [isBatchExporting, setIsBatchExporting] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    () => getSettingsTabFromLocation() ?? "general"
  );
  const [styleEditorId, setStyleEditorId] = useState<NarrativeStyle | "new-style">(
    "new-style"
  );
  const [isStyleModalOpen, setIsStyleModalOpen] = useState(false);
  const [styleModalMode, setStyleModalMode] = useState<"editor" | "import">(
    "editor"
  );
  const [styleImportText, setStyleImportText] = useState("");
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
  const autoApiCheckRef = useRef("");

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
  const selectedNarrativeExample = useMemo(() => {
    const style = preferences.narrativeStylePreference;
    if (!style) {
      return null;
    }

    const preset = narrativeStylePresets.find((item) => item.id === style);
    const presetExample = preset?.examples?.[0];
    if (presetExample) {
      return presetExample;
    }

    return NARRATIVE_STYLE_EXAMPLES[style as SystemNarrativeStyle]?.[
      preferences.uiLanguage
    ] ?? null;
  }, [
    narrativeStylePresets,
    preferences.narrativeStylePreference,
    preferences.uiLanguage,
  ]);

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
    if (!activeProfile?.apiKey) {
      return;
    }

    const checkKey = [
      activeProfile.id,
      activeProfile.apiKey,
      activeProfile.endpoint,
      activeProfile.model,
    ].join(":");
    if (autoApiCheckRef.current === checkKey) {
      return;
    }
    autoApiCheckRef.current = checkKey;
    setApiHealthChecking(true);
    void testApiProfileAction(activeProfile).finally(() =>
      setApiHealthChecking(false)
    );
  }, [activeProfile, testApiProfileAction]);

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
    if (apiProfiles.length === 0) {
      setSelectedProfileId("new-profile");
      setProfileForm(EMPTY_PROFILE_FORM);
      if (!apiPanelInitialized) {
        setApiPanelInitialized(true);
      }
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

      const id = `custom:imported-${Date.now()}` as const;
      upsertNarrativeStylePresetAction({
        id,
        name: parsed.name,
        description: parsed.description,
        promptInstruction: parsed.promptInstruction,
        examples: parsed.examples ?? [],
        source: "imported",
      });
      setStyleEditorId(id);
      setStyleImportText("");
      setIsStyleModalOpen(false);
    } catch {
      setRestoreMessage(t("settings.invalidBackup"));
    }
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

  const handleRequestDeleteProfile = (profile: ApiProfile) => {
    setPendingProfileDelete(profile);
  };

  const handleConfirmDeleteProfile = async () => {
    if (!pendingProfileDelete) {
      return;
    }

    const profile = pendingProfileDelete;
    setPendingProfileDelete(null);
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
          <ApiConnectivityCard
            label={t("settings.lastConnectionTest")}
            checking={apiHealthChecking}
            status={versionInfo.apiStatus}
            lastTestedAt={versionInfo.lastTestedAt}
            lang={preferences.uiLanguage}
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
                          handleRequestDeleteProfile(profile);
                        }
                      }}
                      className="gb-button-danger"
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

      <section className={`${tabSectionClass("general")} mb-10 rounded-2xl border border-[#E8DED8] bg-white p-6 shadow-[0_16px_36px_rgba(47,43,40,0.05)] dark:border-gray-700 dark:bg-gray-800`}>
        <div className="mb-3">
          <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
            {preferences.uiLanguage === "zh"
              ? "首页主动推荐"
              : "Home Recommendations"}
          </h2>
          <p className="mt-2 text-sm font-sans leading-6 text-[#7D746D] dark:text-gray-400">
            {preferences.uiLanguage === "zh"
              ? "控制首页“今日好奇”是否每天第一次进入时在后台调用 AI 生成新内容。"
              : "Control whether Daily Curiosity calls AI in the background on the first home-page visit each day."}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 dark:border-gray-700 dark:bg-gray-900/40">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={preferences.dailyCuriosityAutoRefresh}
              onChange={(event) =>
                setDailyCuriosityAutoRefresh(event.target.checked)
              }
              className="mt-1"
            />
            <span>
              <span className="block font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                {preferences.uiLanguage === "zh"
                  ? "进入首页时刷新今日好奇"
                  : "Refresh Today's Curiosity on home open"}
              </span>
              <span className="mt-1 block font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                {preferences.uiLanguage === "zh"
                  ? "关闭后首页会保持当天固定推荐；开启后，每天第一次进入首页会异步使用已配置的 API Key，根据日期、节庆、季节和最近兴趣生成 3 条新推荐。当日再次进入会复用这组结果，除非你点击“换一组”，因此只在刷新时消耗 Token。"
                  : "When off, the home page keeps the stable daily trio. When on, the first home-page visit each day asynchronously uses your configured API key to generate 3 ideas from the date, seasonal cues, holidays, and recent interests. Later visits reuse that result unless you click Swap, so tokens are only spent on refresh."}
              </span>
            </span>
          </label>
        </div>
      </section>

      <section className={`${tabSectionClass("general")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {preferences.uiLanguage === "zh" ? "阅读排版" : "Reading Typography"}
        </h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <SelectField
            label={preferences.uiLanguage === "zh" ? "正文字体" : "Reading font"}
            value={preferences.readerSettings.font}
            onChange={(value) =>
              setReaderSettings({
                font: value as typeof preferences.readerSettings.font,
              })
            }
            options={[
              {
                value: "system-serif",
                label:
                  preferences.uiLanguage === "zh"
                    ? "多语言 Serif"
                    : "Multilingual serif",
              },
              {
                value: "system-sans",
                label: preferences.uiLanguage === "zh" ? "系统黑体" : "System sans",
              },
              { value: "noto-serif-sc", label: "Noto Serif SC" },
              { value: "lxgw-wenkai", label: "LXGW WenKai" },
              {
                value: "custom",
                label: preferences.uiLanguage === "zh" ? "自定义字体" : "Custom font",
              },
            ]}
          />
          <SelectField
            label={preferences.uiLanguage === "zh" ? "行距" : "Line height"}
            value={String(preferences.readerSettings.lineHeight)}
            onChange={(value) =>
              setReaderSettings({
                lineHeight:
                  Number(value) as typeof preferences.readerSettings.lineHeight,
              })
            }
            options={[
              { value: "1.4", label: preferences.uiLanguage === "zh" ? "紧凑" : "Compact" },
              { value: "1.6", label: preferences.uiLanguage === "zh" ? "标准" : "Standard" },
              { value: "1.8", label: preferences.uiLanguage === "zh" ? "舒展" : "Comfortable" },
              { value: "2", label: preferences.uiLanguage === "zh" ? "宽松" : "Relaxed" },
            ]}
          />
          <SelectField
            label={preferences.uiLanguage === "zh" ? "字距" : "Letter spacing"}
            value={preferences.readerSettings.letterSpacing}
            onChange={(value) =>
              setReaderSettings({
                letterSpacing:
                  value as typeof preferences.readerSettings.letterSpacing,
              })
            }
            options={[
              { value: "normal", label: preferences.uiLanguage === "zh" ? "标准" : "Standard" },
              { value: "0.02em", label: preferences.uiLanguage === "zh" ? "稍松" : "Loose" },
              { value: "0.04em", label: preferences.uiLanguage === "zh" ? "舒展" : "Airy" },
              { value: "0.06em", label: preferences.uiLanguage === "zh" ? "很宽" : "Wide" },
            ]}
          />
          <SelectField
            label={preferences.uiLanguage === "zh" ? "对齐方式" : "Text align"}
            value={preferences.readerSettings.textAlign}
            onChange={(value) =>
              setReaderSettings({
                textAlign:
                  value as typeof preferences.readerSettings.textAlign,
              })
            }
            options={[
              { value: "left", label: preferences.uiLanguage === "zh" ? "左对齐" : "Left" },
              { value: "center", label: preferences.uiLanguage === "zh" ? "居中对齐" : "Center" },
              { value: "right", label: preferences.uiLanguage === "zh" ? "右对齐" : "Right" },
              { value: "justify", label: preferences.uiLanguage === "zh" ? "等宽对齐" : "Justify" },
            ]}
          />
        </div>
        {preferences.readerSettings.font === "custom" && (
          <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <Field
              label="CSS font-family"
              value={preferences.readerSettings.customFontFamily ?? ""}
              onChange={(value) =>
                setReaderSettings({ customFontFamily: value })
              }
            />
            <a
              href="https://fonts.google.com/"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-[#E8DED8] px-4 py-2 text-center font-sans text-sm font-black text-[#7D746D] hover:border-[#FBB929] hover:text-[#2F2B28]"
            >
              {preferences.uiLanguage === "zh" ? "查找字体名称" : "Find fonts"}
            </a>
          </div>
        )}
        <p className="mt-3 text-xs font-sans leading-5 text-gray-500 dark:text-gray-400">
          {preferences.uiLanguage === "zh"
            ? "自定义字体需要填写 CSS font-family 名称，例如从 Google Fonts 页面复制字体名。设备未安装或页面未加载的字体会自动回退到系统字体。"
            : "For custom fonts, enter a CSS font-family name, such as one copied from Google Fonts. If the font is unavailable, Goose Book falls back to system fonts."}
        </p>
      </section>

      <section className={`${tabSectionClass("narrative")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {t("settings.display")}
        </h2>
        <div className="mb-6 rounded-2xl border border-[#FBB929]/40 bg-[#FFF5D6] p-4 font-sans text-sm leading-6 text-[#2F2B28] dark:border-goose-800/40 dark:bg-goose-900/20 dark:text-goose-100">
          <div className="font-black">
            {preferences.uiLanguage === "zh"
              ? "创作参数已迁移到 Workspace"
              : "Creative controls now live in Workspace"}
          </div>
          <p className="mt-1 text-[#7D746D] dark:text-goose-100/80">
            {preferences.uiLanguage === "zh"
              ? "这里保留的是快速探索与新书的默认值。当前图书的文体、语气、节奏、创造性、对白密度和角色密度请在写作空间里调整。"
              : "This page keeps quick-explore and new-book defaults. Genre, tone, pacing, creativity, dialogue density, and character density are adjusted per book in Workspace."}
          </p>
          <Link
            href="/workspace?new=1"
            className="mt-3 inline-flex rounded-full bg-[#2F2B28] px-4 py-2 font-sans text-xs font-black text-white transition-colors hover:bg-[#3B352F] dark:bg-gray-100 dark:text-gray-950"
          >
            {preferences.uiLanguage === "zh"
              ? "打开写作空间"
              : "Open Workspace"}
          </Link>
        </div>
        <div className="grid gap-6">
          <div>
            <label className="mb-2 block text-sm font-sans text-gray-600 dark:text-gray-300">
              {t("settings.fontSize")}: {preferences.fontSize}px
            </label>
            <div className="grid gap-3 sm:grid-cols-5">
              {FONT_SIZE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFontSize(option.value)}
                  className={`rounded-2xl border p-3 text-left transition-colors ${
                    preferences.fontSize === option.value
                      ? "border-goose-400 bg-goose-50 dark:border-goose-500 dark:bg-goose-900/20"
                      : "border-gray-200 bg-white hover:border-goose-200 dark:border-gray-700 dark:bg-gray-900 dark:hover:border-goose-700"
                  }`}
                >
                  <div className="mb-2 font-sans text-xs font-black text-gray-500 dark:text-gray-400">
                    {option.label[preferences.uiLanguage]} · {option.value}px
                  </div>
                  <div
                    className="font-serif leading-snug text-gray-800 dark:text-gray-100"
                    style={{ fontSize: `${option.value}px` }}
                  >
                    Aa 故事
                  </div>
                </button>
              ))}
            </div>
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
            {preferences.narrativeStylePreference && selectedNarrativeExample && (
              <div className="mt-4 rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 dark:border-gray-700 dark:bg-gray-900/40">
                <div className="mb-2 text-xs font-sans font-black uppercase tracking-[0.14em] text-[#E89B00]">
                  {preferences.uiLanguage === "zh" ? "示例" : "Example"}
                </div>
                <div className="mb-2 text-sm font-sans font-semibold text-[#2F2B28] dark:text-gray-100">
                  {NARRATIVE_STYLES.find(
                    (style) =>
                      style.id === preferences.narrativeStylePreference
                  )?.name[preferences.uiLanguage] ??
                    narrativeStylePresets.find(
                      (preset) =>
                        preset.id === preferences.narrativeStylePreference
                    )?.name}
                </div>
                <p className="text-sm leading-6 text-[#7D746D] dark:text-gray-300">
                  {selectedNarrativeExample}
                </p>
              </div>
            )}
            <div className="mt-4 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
              <div
                className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
                  narrativeStylePresets.length > 0 ? "mb-3" : ""
                }`}
              >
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
                      setStyleModalMode("editor");
                      setIsStyleModalOpen(true);
                    }}
                    className="rounded-lg border border-goose-200 px-3 py-1.5 text-sm font-sans text-goose-700 transition-colors hover:bg-goose-50 dark:border-goose-700 dark:text-goose-300 dark:hover:bg-goose-900/20"
                  >
                    {preferences.uiLanguage === "zh"
                      ? "创建风格"
                      : "New Style"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStyleImportText("");
                      setStyleModalMode("import");
                      setIsStyleModalOpen(true);
                    }}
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
                          setStyleModalMode("editor");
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
          title={
            styleModalMode === "import"
              ? preferences.uiLanguage === "zh"
                ? "导入自定义风格"
                : "Import Custom Style"
              : preferences.uiLanguage === "zh"
                ? "风格编辑器"
                : "Style Editor"
          }
          onClose={() => setIsStyleModalOpen(false)}
        >
          <div className="space-y-4">
            {styleModalMode === "editor" ? (
              <>
                <Field
                  label={preferences.uiLanguage === "zh" ? "名称" : "Name"}
                  value={styleForm.name}
                  onChange={(value) =>
                    setStyleForm((current) => ({ ...current, name: value }))
                  }
                />
                <Field
                  label={
                    preferences.uiLanguage === "zh" ? "描述" : "Description"
                  }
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
                <button
                  type="button"
                  onClick={handleSaveStylePreset}
                  className="rounded-lg bg-goose-500 px-4 py-2 text-sm font-sans text-white transition-colors hover:bg-goose-600"
                >
                  {t("settings.saveStyle")}
                </button>
              </>
            ) : (
              <>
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
                ? "导入"
                : "Import"}
            </button>
              </>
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
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm font-sans text-gray-600 dark:border-gray-700 dark:bg-gray-900/30 dark:text-gray-300">
              {preferences.uiLanguage === "zh"
                ? "深度探索用于 Gaggle 和 V-Formation 这类长篇阅读：系统会先生成目录或分支地图，再让你按章节、按分支继续。"
                : "Deep Exploration powers longer Gaggle and V-Formation reads. Goose Book creates an outline or branch map first, then lets you continue chapter by chapter or branch by branch."}
            </div>
            <div className="rounded-xl border border-goose-200 bg-goose-50 p-4 text-sm font-sans text-goose-800 dark:border-goose-800/30 dark:bg-goose-900/20 dark:text-goose-200">
              {preferences.uiLanguage === "zh"
                ? "使用方式：在阅读器里切换到 Gaggle 或 V-Formation，先确认结构，再点击继续下一章或进入某个分支。"
                : "How to use it: switch to Gaggle or V-Formation in the reader, review the structure, then continue the next chapter or enter a branch."}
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
            secondaryValue="tokens"
          />
          <MetricCard
            label={t("settings.thisMonth")}
            primaryValue={tokenSummary.month.totalTokens.toLocaleString()}
            secondaryValue="tokens"
          />
          <MetricCard
            label={t("settings.total")}
            primaryValue={tokenSummary.total.totalTokens.toLocaleString()}
            secondaryValue="tokens"
          />
          <MetricCard
            label={
              preferences.uiLanguage === "zh" ? "深度模式" : "Deep mode"
            }
            primaryValue={tokenSummary.deepMode.totalTokens.toLocaleString()}
            secondaryValue="tokens"
          />
        </div>
      </section>

      <section className={`${tabSectionClass("sync")} mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800`}>
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
              {preferences.uiLanguage === "zh" ? "合集导出" : "Collection export"}
            </h2>
            <p className="mt-2 max-w-2xl text-sm font-sans text-gray-500 dark:text-gray-400">
              {preferences.uiLanguage === "zh"
                ? "把收藏、某个标签、学习路径或最近日记整理成一个文件。先选导出范围，再选格式，最后点击导出。"
                : "Package favorites, a tag, a learning path, or recent journal entries into one file. Choose the scope, choose the format, then export."}
            </p>
          </div>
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

            <button
              type="button"
              onClick={() => void handleBatchExport(batchExportFormat)}
              disabled={isBatchExporting}
              className="w-full rounded-xl bg-goose-500 px-4 py-3 text-sm font-sans font-black text-white transition-colors hover:bg-goose-600 disabled:opacity-50"
            >
              {isBatchExporting
                ? preferences.uiLanguage === "zh"
                  ? "导出中..."
                  : "Exporting..."
                : preferences.uiLanguage === "zh"
                ? "按当前格式导出"
                : "Export selected format"}
            </button>

            <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-sans text-gray-600 dark:border-gray-700 dark:bg-gray-900/30 dark:text-gray-300">
              {preferences.uiLanguage === "zh"
                ? "Markdown 适合二次编辑，EPUB 适合大多数阅读器，Kindle 友好 EPUB 适合导入 Kindle，PDF 适合打印和归档。"
                : "Markdown is best for editing, EPUB works for most readers, Kindle-friendly EPUB is for Kindle import, and PDF is best for printing or archiving."}
            </div>

            {batchExportMessage && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-sans text-gray-600 dark:border-gray-700 dark:bg-gray-900/30 dark:text-gray-300">
                {batchExportMessage}
              </div>
            )}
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

      <ConfirmDialog
        open={Boolean(pendingProfileDelete)}
        title={t("settings.deleteProfile")}
        description={
          pendingProfileDelete
            ? `${t("settings.deleteProfile")} "${pendingProfileDelete.name}"?`
            : ""
        }
        confirmLabel={t("general.delete")}
        cancelLabel={t("general.cancel")}
        tone="danger"
        onConfirm={() => void handleConfirmDeleteProfile()}
        onCancel={() => setPendingProfileDelete(null)}
      />

    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="gb-metric-card">
      <div className="mb-1 text-sm font-sans text-gray-500 dark:text-gray-400">
        {label}
      </div>
      <div className="break-words text-base font-semibold text-gray-800 dark:text-gray-100">
        <AnimatedValue value={value} />
      </div>
    </div>
  );
}

function ApiConnectivityCard({
  checking,
  label,
  lang,
  lastTestedAt,
  status,
}: {
  checking: boolean;
  label: string;
  lang: "zh" | "en";
  lastTestedAt?: string;
  status: VersionInfoSnapshot["apiStatus"];
}) {
  const isAvailable = status === "available";
  const statusLabel = checking
    ? lang === "zh"
      ? "检查中..."
      : "Checking..."
    : isAvailable
    ? lang === "zh"
      ? "已连通"
      : "Connected"
    : status === "failed"
    ? lang === "zh"
      ? "连接失败"
      : "Failed"
    : status === "unconfigured"
    ? lang === "zh"
      ? "未配置"
      : "Not configured"
    : lang === "zh"
    ? "待检查"
    : "Not checked";
  const timeLabel = lastTestedAt
    ? new Date(lastTestedAt).toLocaleString(lang === "zh" ? "zh-CN" : "en-US")
    : lang === "zh"
    ? "暂无检查记录"
    : "No check yet";

  return (
    <div className="gb-metric-card">
      <div className="mb-1 text-sm font-sans text-gray-500 dark:text-gray-400">
        {label}
      </div>
      <div
        className={`flex items-center gap-2 text-base font-semibold ${
          isAvailable
            ? "text-green-700 dark:text-green-300"
            : status === "failed"
            ? "text-red-700 dark:text-red-300"
            : "text-gray-800 dark:text-gray-100"
        }`}
      >
        <span
          className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs ${
            isAvailable
              ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-200"
              : "bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
          }`}
        >
          {isAvailable ? "✓" : checking ? "…" : "!"}
        </span>
        {statusLabel}
      </div>
      <div className="mt-1 text-xs font-sans text-gray-500 dark:text-gray-400">
        {lang === "zh" ? "上次检查：" : "Last checked: "}
        {timeLabel}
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
  const [mounted, setMounted] = useState(false);
  const titleId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-gray-950/45 px-3 py-3 backdrop-blur-sm sm:px-4 sm:py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-[min(44rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-800"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-gray-100 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800 sm:px-6">
          <h3
            id={titleId}
            className="text-lg font-semibold text-gray-800 dark:text-gray-100"
          >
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
        <div className="max-h-[calc(100dvh-5.5rem)] overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {children}
        </div>
      </div>
    </div>,
    document.body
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
              <AnimatedValue value={value} />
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
    <div className="gb-metric-card">
      <div className="mb-1 text-sm font-sans text-gray-500 dark:text-gray-400">
        {label}
      </div>
      <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">
        <AnimatedValue value={primaryValue} />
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
