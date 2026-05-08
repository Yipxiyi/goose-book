"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { NarrativeStyleSelector } from "@/components/shared/NarrativeStyleSelector";
import {
  APP_ENVIRONMENT,
  APP_VERSION,
  LAYERS,
  STORY_LANGUAGE_OPTIONS,
  getStoryLanguageLabel,
} from "@/constants";
import { summarizeInterestProfile, summarizeTokenUsage } from "@/lib/services";
import {
  clearHistory,
  clearTokenUsage,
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
  LLMConfig,
  NarrativeStyle,
  NarrativeStylePreset,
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

export default function SettingsPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    activateApiProfileAction,
    apiProfiles,
    deleteNarrativeStylePresetAction,
    deleteApiProfileAction,
    llmConfig,
    loadPreferences,
    narrativeStylePresets,
    preferences,
    refreshStorageMode,
    setDeepExplorationPreferences,
    setFontSize,
    setNarrativeStylePreference,
    setPreferredDepth,
    setStoryLanguagePreference,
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
    loadStories,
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
  const [clearTokensAlongsideHistory, setClearTokensAlongsideHistory] =
    useState(false);
  const [styleEditorId, setStyleEditorId] = useState<NarrativeStyle | "new-style">(
    "new-style"
  );
  const [isStyleModalOpen, setIsStyleModalOpen] = useState(false);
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

  const activeProfile = useMemo(
    () => apiProfiles.find((profile) => profile.isActive) ?? null,
    [apiProfiles]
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

  useEffect(() => {
    loadHistory();
    loadFavorites();
    loadJournal();
    loadStories();
    refreshStorageMode();
    getAllTokenUsage().then(setTokenRecords);
  }, [loadFavorites, loadHistory, loadJournal, loadStories, refreshStorageMode]);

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

      setStyleEditorId("new-style");
      setIsStyleModalOpen(true);
      setStyleForm({
        id: "new-style",
        name: parsed.name,
        description: parsed.description,
        promptInstruction: parsed.promptInstruction,
        examples: (parsed.examples ?? []).join("\n"),
        source: "imported",
      });
      setStyleImportText("");
      setRestoreMessage("");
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

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-3xl font-bold text-gray-800 dark:text-gray-100">
        {t("settings.title")}
      </h1>

      <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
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

      <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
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

      <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
        <h2 className="mb-4 text-xl font-bold text-gray-700 dark:text-gray-200 font-sans">
          {t("settings.language")}
        </h2>
        <div className="grid gap-6 lg:grid-cols-2">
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
            <label className="mb-2 block text-sm font-sans text-gray-600 dark:text-gray-300">
              {t("settings.storyLanguage")}
            </label>
            <select
              value={preferences.storyLanguagePreference}
              onChange={(event) =>
                setStoryLanguagePreference(
                  event.target.value as StoryLanguagePreference
                )
              }
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-sans text-gray-800 focus:border-goose-400 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
            >
              {STORY_LANGUAGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.labels[preferences.uiLanguage]}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs font-sans text-gray-500 dark:text-gray-400">
              {t("settings.storyLanguageHint")}
            </p>
          </div>
        </div>
      </section>

      <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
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
                ? "导入到编辑器"
                : "Load Into Editor"}
            </button>
          </div>
        </Modal>
      )}

      <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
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

      <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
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

      <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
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

      <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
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

      <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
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

      <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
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

      <section className="mb-10 grid gap-6 xl:grid-cols-2">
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
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-sans text-gray-800 focus:border-goose-400 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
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
