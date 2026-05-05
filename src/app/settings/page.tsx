"use client";

import { useState, useEffect } from "react";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import {
  testLLMConnection,
  type TokenUsageEntry,
  getTokenUsageByPeriod,
} from "@/lib/storage";
import { NARRATIVE_STYLES, LAYERS } from "@/constants";
import { NarrativeStyleSelector } from "@/components/shared/NarrativeStyleSelector";
import type { LLMConfig, Language, NarrativeStyle, Theme } from "@/types";
import { LLM_PROVIDER_DEFAULTS } from "@/types";

export default function SettingsPage() {
  const {
    t,
    preferences,
    llmConfig,
    setUILanguage,
    setStoryLanguage,
    setFontSize,
    setNarrativeStylePreference,
    setPreferredDepth,
    setTheme,
    saveLLMConfigAction,
  } = usePreferencesStore();

  const { history, favorites, loadHistory, loadFavorites } = useStoryStore();
  const lang = preferences.uiLanguage;

  // LLM config form state
  const [provider, setProvider] = useState<LLMConfig["provider"]>(
    llmConfig?.provider ?? "openai"
  );
  const [apiKey, setApiKey] = useState(llmConfig?.apiKey ?? "");
  const [endpoint, setEndpoint] = useState(
    llmConfig?.endpoint ?? LLM_PROVIDER_DEFAULTS.openai.endpoint
  );
  const [model, setModel] = useState(
    llmConfig?.model ?? LLM_PROVIDER_DEFAULTS.openai.model
  );
  const [maxTokens, setMaxTokens] = useState(llmConfig?.maxTokens ?? 4000);

  const [testStatus, setTestStatus] = useState<
    "idle" | "testing" | "success" | "error"
  >("idle");
  const [testError, setTestError] = useState("");
  const [saved, setSaved] = useState(false);

  // Token usage
  const [tokenPeriod, setTokenPeriod] = useState<"day" | "week" | "month">(
    "day"
  );
  const [tokenStats, setTokenStats] = useState<TokenUsageEntry[]>([]);

  useEffect(() => {
    loadHistory();
    loadFavorites();
  }, [loadHistory, loadFavorites]);

  useEffect(() => {
    getTokenUsageByPeriod(tokenPeriod).then(setTokenStats);
  }, [tokenPeriod]);

  // Update defaults when provider changes
  useEffect(() => {
    const defaults = LLM_PROVIDER_DEFAULTS[provider];
    if (!llmConfig || llmConfig.provider !== provider) {
      setEndpoint(defaults.endpoint);
      setModel(defaults.model);
    }
  }, [provider, llmConfig]);

  const handleTestConnection = async () => {
    setTestStatus("testing");
    setTestError("");

    const config: LLMConfig = {
      provider,
      apiKey,
      endpoint,
      model,
      maxTokens,
    };

    const result = await testLLMConnection(config);
    setTestStatus(result.success ? "success" : "error");
    if (!result.success) setTestError(result.error ?? "");
  };

  const handleSave = async () => {
    const config: LLMConfig = {
      provider,
      apiKey,
      endpoint,
      model,
      maxTokens,
    };
    await saveLLMConfigAction(config);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const totalTokens = tokenStats.reduce(
    (sum, e) => sum + e.totalTokens,
    0
  );
  const totalCost = tokenStats.reduce(
    (sum, e) => sum + e.estimatedCost,
    0
  );

  return (
    <div className="max-w-2xl lg:max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-8">
        {t("settings.title")}
      </h1>

      {/* API Configuration */}
      <section className="mb-10">
        <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 mb-4 font-sans">
          {t("settings.apiConfig")}
        </h2>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
          {/* Provider */}
          <div>
            <label className="block text-sm font-sans text-gray-600 dark:text-gray-300 mb-1">
              {t("settings.provider")}
            </label>
            <select
              value={provider}
              onChange={(e) =>
                setProvider(e.target.value as LLMConfig["provider"])
              }
              className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg font-sans text-sm focus:border-goose-400 focus:outline-none bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
            >
              <option value="openai">OpenAI</option>
              <option value="claude">Claude (Anthropic)</option>
              <option value="custom">
                {lang === "zh" ? "自定义 (OpenAI 兼容)" : "Custom (OpenAI-compatible)"}
              </option>
            </select>
          </div>

          {/* API Key */}
          <div>
            <label className="block text-sm font-sans text-gray-600 dark:text-gray-300 mb-1">
              {t("settings.apiKey")}
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
              className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg font-mono text-sm focus:border-goose-400 focus:outline-none bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
            />
          </div>

          {/* Endpoint */}
          <div>
            <label className="block text-sm font-sans text-gray-600 dark:text-gray-300 mb-1">
              {t("settings.endpoint")}
            </label>
            <input
              type="text"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg font-mono text-sm focus:border-goose-400 focus:outline-none bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
            />
          </div>

          {/* Model */}
          <div>
            <label className="block text-sm font-sans text-gray-600 dark:text-gray-300 mb-1">
              {t("settings.model")}
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg font-mono text-sm focus:border-goose-400 focus:outline-none bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
            />
          </div>

          {/* Max Tokens */}
          <div>
            <label className="block text-sm font-sans text-gray-600 dark:text-gray-300 mb-1">
              {t("settings.maxTokens")}
            </label>
            <input
              type="number"
              value={maxTokens}
              onChange={(e) => setMaxTokens(parseInt(e.target.value) || 4000)}
              className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg font-sans text-sm focus:border-goose-400 focus:outline-none bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleTestConnection}
              disabled={!apiKey || testStatus === "testing"}
              className="px-4 py-2 text-sm font-sans border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
            >
              {testStatus === "testing"
                ? lang === "zh"
                  ? "测试中..."
                  : "Testing..."
                : t("settings.testConnection")}
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 text-sm font-sans bg-goose-500 text-white rounded-lg hover:bg-goose-600"
            >
              {saved ? t("general.saved") : t("settings.save")}
            </button>
          </div>

          {/* Test result */}
          {testStatus === "success" && (
            <div className="text-sm text-green-600 font-sans">
              ✅ {t("settings.connectionSuccess")}
            </div>
          )}
          {testStatus === "error" && (
            <div className="text-sm text-red-600 font-sans">
              ❌ {t("settings.connectionFailed")}: {testError}
            </div>
          )}
        </div>
      </section>

      {/* Language settings */}
      <section className="mb-10">
        <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 mb-4 font-sans">
          {t("settings.language")}
        </h2>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
          <div>
            <label className="block text-sm font-sans text-gray-600 dark:text-gray-300 mb-2">
              {t("settings.uiLanguage")}
            </label>
            <div className="flex gap-2">
              {(["zh", "en"] as Language[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setUILanguage(l)}
                  className={`px-4 py-2 rounded-lg text-sm font-sans ${
                    preferences.uiLanguage === l
                      ? "bg-goose-500 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {l === "zh" ? "中文" : "English"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-sans text-gray-600 dark:text-gray-300 mb-2">
              {t("settings.storyLanguage")}
            </label>
            <div className="flex gap-2">
              {(["zh", "en"] as Language[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setStoryLanguage(l)}
                  className={`px-4 py-2 rounded-lg text-sm font-sans ${
                    preferences.storyLanguage === l
                      ? "bg-goose-500 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {l === "zh" ? "中文" : "English"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Display settings */}
      <section className="mb-10">
        <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 mb-4 font-sans">
          {t("settings.display")}
        </h2>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
          {/* Font size */}
          <div>
            <label className="block text-sm font-sans text-gray-600 dark:text-gray-300 mb-2">
              {t("settings.fontSize")}: {preferences.fontSize}px
            </label>
            <input
              type="range"
              min="12"
              max="24"
              value={preferences.fontSize}
              onChange={(e) => setFontSize(parseInt(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-400 font-sans">
              <span>12px</span>
              <span>24px</span>
            </div>
          </div>

          {/* Theme */}
          <div>
            <label className="block text-sm font-sans text-gray-600 dark:text-gray-300 mb-2">
              {t("settings.theme")}
            </label>
            <div className="flex gap-2">
              {(["light", "dark", "system"] as Theme[]).map((theme) => (
                <button
                  key={theme}
                  onClick={() => setTheme(theme)}
                  className={`px-4 py-2 rounded-lg text-sm font-sans ${
                    preferences.theme === theme
                      ? "bg-goose-500 text-white"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                  }`}
                >
                  {t(`settings.theme${theme.charAt(0).toUpperCase() + theme.slice(1)}`)}
                </button>
              ))}
            </div>
          </div>

          {/* Preferred depth */}
          <div>
            <label className="block text-sm font-sans text-gray-600 dark:text-gray-300 mb-2">
              {lang === "zh" ? "默认阅读深度" : "Default Reading Depth"}
            </label>
            <div className="flex gap-2 flex-wrap">
              {LAYERS.map((layer) => (
                <button
                  key={layer.level}
                  onClick={() => setPreferredDepth(layer.level)}
                  className={`px-3 py-1.5 rounded-full text-sm font-sans ${
                    preferences.preferredDepth === layer.level
                      ? "bg-goose-500 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {layer.code}
                </button>
              ))}
            </div>
          </div>

          {/* Narrative style */}
          <div>
            <label className="block text-sm font-sans text-gray-600 dark:text-gray-300 mb-2">
              {t("settings.narrativeStyle")}
            </label>
            <NarrativeStyleSelector
              value={preferences.narrativeStylePreference}
              onChange={setNarrativeStylePreference}
              lang={lang}
            />
          </div>
        </div>
      </section>

      {/* Token usage */}
      <section className="mb-10">
        <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 mb-4 font-sans">
          {t("settings.tokenUsage")}
        </h2>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex gap-2 mb-4">
            {(["day", "week", "month"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setTokenPeriod(p)}
                className={`px-3 py-1.5 rounded-lg text-sm font-sans ${
                  tokenPeriod === p
                    ? "bg-goose-500 text-white"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
              >
                {t(`settings.${p === "day" ? "today" : p === "week" ? "thisWeek" : "thisMonth"}`)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div className="text-sm text-gray-500 dark:text-gray-400 font-sans">
                {t("settings.totalTokens")}
              </div>
              <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                {totalTokens.toLocaleString()}
              </div>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div className="text-sm text-gray-500 dark:text-gray-400 font-sans">
                {t("settings.estimatedCost")}
              </div>
              <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                ${totalCost.toFixed(4)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mb-10">
        <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 mb-4 font-sans">
          {lang === "zh" ? "统计" : "Statistics"}
        </h2>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-gray-500 dark:text-gray-400 font-sans">
                {lang === "zh" ? "总故事数" : "Total Stories"}
              </div>
              <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                {preferences.totalStoriesRead}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500 dark:text-gray-400 font-sans">
                {lang === "zh" ? "收藏数" : "Favorites"}
              </div>
              <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                {favorites.length}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500 dark:text-gray-400 font-sans">
                {lang === "zh" ? "历史记录" : "History"}
              </div>
              <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                {history.length}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500 dark:text-gray-400 font-sans">
                {lang === "zh" ? "总阅读时间" : "Total Time"}
              </div>
              <div className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                {Math.round(preferences.totalTimeSpent / 60)}{" "}
                {lang === "zh" ? "分钟" : "min"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Reading history */}
      {history.length > 0 && (
        <section className="mb-10">
          <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200 mb-4 font-sans">
            {t("settings.history")}
          </h2>
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
            {history.slice(0, 20).map((entry) => (
              <a
                key={entry.storyId}
                href={`/reader?id=${entry.storyId}`}
                className="block p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
              >
                <div className="font-bold text-gray-800 dark:text-gray-100 text-sm">
                  {entry.title}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 font-sans mt-1">
                  {new Date(entry.visitedAt).toLocaleDateString(
                    lang === "zh" ? "zh-CN" : "en-US"
                  )}
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
