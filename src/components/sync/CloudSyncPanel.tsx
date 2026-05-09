"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getSyncSession,
  mergeAndUploadSnapshot,
  mergeRemoteSnapshotIntoLocal,
  requestMagicLink,
  signOutFromSync,
  subscribeToSnapshotChanges,
  uploadLocalSnapshot,
} from "@/lib/services";
import {
  clearSyncProviderConfig,
  clearSyncRuntimeSnapshot,
  getSyncRuntimeSnapshot,
  saveSyncRuntimeSnapshot,
} from "@/lib/storage/localstorage";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import type { SyncProviderConfig, SyncRuntimeSnapshot } from "@/types";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}

const HOSTED_SYNC_CONFIG: SyncProviderConfig = {
  projectUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  tableName: "user_snapshots",
};

export function CloudSyncPanel() {
  const {
    loadPreferences,
    preferences,
    refreshStorageMode,
    setSyncMode,
  } = usePreferencesStore();
  const {
    loadFavorites,
    loadHistory,
    loadJournal,
    loadLearningPaths,
    loadStories,
  } = useStoryStore();
  const [syncRuntime, setSyncRuntime] = useState<SyncRuntimeSnapshot>({
    status: "unconfigured",
  });
  const [isSyncBusy, setIsSyncBusy] = useState(false);
  const [installPromptEvent, setInstallPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [syncEmail, setSyncEmail] = useState("");
  const [magicLinkSentTo, setMagicLinkSentTo] = useState("");

  const hasSyncConfig = Boolean(
    HOSTED_SYNC_CONFIG.projectUrl.trim() &&
      HOSTED_SYNC_CONFIG.publishableKey.trim()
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
          authenticating: "等待登录",
          authenticated: "已登录",
          syncing: "同步中",
          error: "配置错误",
        }[syncRuntime.status]
      : {
          unconfigured: "Unconfigured",
          ready: "Configured",
          authenticating: "Waiting for sign-in",
          authenticated: "Signed in",
          syncing: "Syncing",
          error: "Error",
        }[syncRuntime.status];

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
    const runtime = getSyncRuntimeSnapshot();
    const nextRuntime =
      hasSyncConfig && runtime.status === "unconfigured"
        ? saveSyncRuntimeSnapshot({
            status: "ready",
            lastError: undefined,
          })
        : runtime;
    setSyncRuntime(nextRuntime);
  }, [hasSyncConfig]);

  useEffect(() => {
    if (!hasSyncConfig) {
      return;
    }

    void getSyncSession(HOSTED_SYNC_CONFIG)
      .then((session) => {
        if (!session?.user) {
          return;
        }

        const nextRuntime = saveSyncRuntimeSnapshot({
          status: "authenticated",
          userEmail: session.user.email ?? session.user.id,
          lastError: undefined,
        });
        setSyncRuntime(nextRuntime);
      })
      .catch(() => undefined);
  }, [hasSyncConfig]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const updateOnlineState = () => setIsOffline(!window.navigator.onLine);
    const updateStandaloneState = () => {
      const navigatorWithStandalone = window.navigator as Navigator & {
        standalone?: boolean;
      };
      setIsStandalone(
        window.matchMedia("(display-mode: standalone)").matches ||
          navigatorWithStandalone.standalone === true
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
    if (!canRunCloudSync) {
      return;
    }

    let disposed = false;
    let cleanup: undefined | (() => void | Promise<void>);

    void subscribeToSnapshotChanges(HOSTED_SYNC_CONFIG, async (snapshot) => {
      if (disposed) {
        return;
      }

      await mergeRemoteSnapshotIntoLocal(snapshot);
      const session = await getSyncSession(HOSTED_SYNC_CONFIG).catch(() => null);
      if (disposed) {
        return;
      }

      await refreshAfterSync(
        snapshot.updatedAt,
        session?.user.email ?? session?.user.id
      );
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
  }, [canRunCloudSync, refreshAfterSync]);

  const handleEmailSyncSignIn = async () => {
    if (!hasSyncConfig) {
      return;
    }

    const email = syncEmail.trim();
    if (!email) {
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError:
          preferences.uiLanguage === "zh"
            ? "请输入邮箱地址。"
            : "Enter an email address.",
      });
      setSyncRuntime(failedRuntime);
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
        HOSTED_SYNC_CONFIG,
        email,
        `${window.location.origin}/profile?sync=callback`
      );
      setMagicLinkSentTo(email);
    } catch (error) {
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError:
          error instanceof Error ? error.message : "Email sign-in failed",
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
      const result = await uploadLocalSnapshot(HOSTED_SYNC_CONFIG);
      const session = await getSyncSession(HOSTED_SYNC_CONFIG);
      await refreshAfterSync(
        result.uploadedAt,
        session?.user.email ?? session?.user.id
      );
    } catch (error) {
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError:
          error instanceof Error ? error.message : "Cloud sync failed",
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
      const result = await mergeAndUploadSnapshot(HOSTED_SYNC_CONFIG);
      const session = await getSyncSession(HOSTED_SYNC_CONFIG);
      await refreshAfterSync(
        result.uploadedAt,
        session?.user.email ?? session?.user.id
      );
    } catch (error) {
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError:
          error instanceof Error ? error.message : "Cloud sync failed",
      });
      setSyncRuntime(failedRuntime);
    } finally {
      setIsSyncBusy(false);
    }
  };

  const handleSyncSignOut = async () => {
    if (!hasSyncConfig) {
      return;
    }

    setIsSyncBusy(true);
    try {
      await signOutFromSync(HOSTED_SYNC_CONFIG);
      clearSyncRuntimeSnapshot();
      setSyncRuntime({ status: "ready" });
      setSyncMode("local");
    } catch (error) {
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError:
          error instanceof Error ? error.message : "Sign out failed",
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
    setSyncRuntime({
      status: hasSyncConfig ? "ready" : "unconfigured",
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

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <div className="rounded-[24px] border border-[#E8DED8] bg-white p-5 shadow-[0_16px_36px_rgba(47,43,40,0.08)] dark:border-gray-700 dark:bg-gray-900">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-base font-black text-[#2F2B28] dark:text-gray-100">
              {preferences.uiLanguage === "zh"
                ? "PWA 安装与离线"
                : "PWA install & offline"}
            </div>
            <div className="mt-1 text-sm font-sans text-[#7D746D] dark:text-gray-400">
              {preferences.uiLanguage === "zh"
                ? "离线时继续打开已读故事，联网后再探索与同步。"
                : "Keep read stories available offline, then explore and sync when the network returns."}
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-sans font-black ${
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

        <div className="space-y-3 text-sm font-sans text-[#7D746D] dark:text-gray-300">
          <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
            {isStandalone
              ? preferences.uiLanguage === "zh"
                ? "已作为独立应用安装。"
                : "Installed as a standalone app."
              : installPromptEvent
                ? preferences.uiLanguage === "zh"
                  ? "当前浏览器已满足安装条件，可以直接安装。"
                  : "This browser is installable right now."
                : preferences.uiLanguage === "zh"
                  ? "如果浏览器没有显示安装按钮，也可以通过浏览器菜单添加到主屏幕。"
                  : "If the browser does not show an install button, use Add to Home Screen from the browser menu."}
          </div>
          <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
            {preferences.uiLanguage === "zh"
              ? "离线时不会发起新的故事生成。已缓存故事仍可阅读。"
              : "New story generation is paused while offline. Cached stories remain readable."}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleInstallApp()}
            disabled={!installPromptEvent || isStandalone}
            className="rounded-full bg-[#FBB929] px-4 py-2 text-sm font-sans font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00] disabled:opacity-50"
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
            className="rounded-full border border-[#E8DED8] bg-white px-4 py-2 text-sm font-sans font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            {preferences.uiLanguage === "zh" ? "查看离线页" : "Open offline page"}
          </a>
        </div>
      </div>

      <div className="rounded-[24px] border border-[#E8DED8] bg-white p-5 shadow-[0_16px_36px_rgba(47,43,40,0.08)] dark:border-gray-700 dark:bg-gray-900">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-base font-black text-[#2F2B28] dark:text-gray-100">
              {preferences.uiLanguage === "zh"
                ? "Goose Book 云同步"
                : "Goose Book cloud sync"}
            </div>
            <div className="mt-1 text-sm font-sans text-[#7D746D] dark:text-gray-400">
              {preferences.uiLanguage === "zh"
                ? "默认只保存在本地。登录后，故事、进度、收藏和设置会通过官方服务同步。"
                : "Local is the default. After sign-in, stories, progress, favorites, and settings sync through the official service."}
            </div>
          </div>
          <span className="rounded-full bg-[#F6F1EE] px-3 py-1 text-xs font-sans font-black text-[#2F2B28] dark:bg-gray-800 dark:text-gray-100">
            {syncStatusLabel}
          </span>
        </div>

        <div className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSyncMode("local")}
              className={`rounded-[20px] border p-4 text-left transition-colors ${
                preferences.syncMode === "local"
                  ? "border-[#FBB929] bg-[#FFF5D6] text-[#2F2B28] dark:border-goose-500 dark:bg-goose-900/20 dark:text-goose-200"
                  : "border-[#E8DED8] bg-[#F6F1EE] text-[#2F2B28] hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              }`}
            >
              <div className="font-black">
                {preferences.uiLanguage === "zh" ? "仅保留在本地" : "Local only"}
              </div>
              <div className="mt-1 text-sm text-[#7D746D] dark:text-gray-400">
                {preferences.uiLanguage === "zh"
                  ? "不登录，不上传，数据留在当前浏览器。"
                  : "No sign-in, no upload, data stays in this browser."}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSyncMode("cloud")}
              className={`rounded-[20px] border p-4 text-left transition-colors ${
                preferences.syncMode === "cloud"
                  ? "border-[#FBB929] bg-[#FFF5D6] text-[#2F2B28] dark:border-goose-500 dark:bg-goose-900/20 dark:text-goose-200"
                  : "border-[#E8DED8] bg-[#F6F1EE] text-[#2F2B28] hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              }`}
            >
              <div className="font-black">
                {preferences.uiLanguage === "zh" ? "登录云同步" : "Cloud sync"}
              </div>
              <div className="mt-1 text-sm text-[#7D746D] dark:text-gray-400">
                {preferences.uiLanguage === "zh"
                  ? "登录后以云端为权威，本地保留缓存。"
                  : "After sign-in, cloud becomes authoritative and this device keeps a local cache."}
              </div>
            </button>
          </div>

          {!hasSyncConfig && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-sans text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">
              {preferences.uiLanguage === "zh"
                ? "云同步服务尚未在部署环境中配置。"
                : "Cloud sync is not configured in this deployment environment."}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <InfoCard
              label={preferences.uiLanguage === "zh" ? "当前用户" : "Current user"}
              value={syncRuntime.userEmail ?? "-"}
            />
            <InfoCard
              label={
                preferences.uiLanguage === "zh" ? "最近同步时间" : "Last sync"
              }
              value={
                syncRuntime.lastSyncedAt
                  ? new Date(syncRuntime.lastSyncedAt).toLocaleString(
                      preferences.uiLanguage === "zh" ? "zh-CN" : "en-US"
                    )
                  : "-"
              }
            />
          </div>

          <div className="rounded-[20px] border border-[#E8DED8] bg-[#F6F1EE] p-4 dark:border-gray-700 dark:bg-gray-800">
            <label
              htmlFor="sync-email"
              className="text-sm font-sans font-black text-[#2F2B28] dark:text-gray-100"
            >
              {preferences.uiLanguage === "zh"
                ? "邮箱登录云同步"
                : "Email sign-in for cloud sync"}
            </label>
            <p className="mt-1 text-sm font-sans leading-6 text-[#7D746D] dark:text-gray-400">
              {preferences.uiLanguage === "zh"
                ? "输入邮箱后会收到一封登录邮件。点开邮件即可完成注册或登录，不需要密码。"
                : "Enter your email and Goose Book will send a sign-in link. No password is required."}
            </p>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input
                id="sync-email"
                type="email"
                value={syncEmail}
                onChange={(event) => setSyncEmail(event.target.value)}
                placeholder={
                  preferences.uiLanguage === "zh"
                    ? "you@example.com"
                    : "you@example.com"
                }
                disabled={preferences.syncMode !== "cloud" || isSyncBusy}
                className="min-w-0 flex-1 rounded-full border border-[#E8DED8] bg-white px-4 py-2.5 text-sm font-sans text-[#2F2B28] outline-none transition-colors placeholder:text-[#B4AAA2] focus:border-[#FBB929] disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              <button
                type="button"
                onClick={() => void handleEmailSyncSignIn()}
                disabled={
                  preferences.syncMode !== "cloud" || !hasSyncConfig || isSyncBusy
                }
                className="rounded-full bg-[#FBB929] px-4 py-2.5 text-sm font-sans font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00] disabled:opacity-50"
              >
                {isSyncBusy
                  ? preferences.uiLanguage === "zh"
                    ? "发送中..."
                    : "Sending..."
                  : preferences.uiLanguage === "zh"
                    ? "发送登录邮件"
                    : "Send sign-in link"}
              </button>
            </div>
            {magicLinkSentTo && (
              <div className="mt-3 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-sans text-green-800 dark:border-green-800/30 dark:bg-green-900/20 dark:text-green-200">
                {preferences.uiLanguage === "zh"
                  ? `登录邮件已发送到 ${magicLinkSentTo}。请在邮件中点开链接回到 Goose Book。`
                  : `A sign-in link was sent to ${magicLinkSentTo}. Open it from your email to return to Goose Book.`}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void handleSyncSignOut()}
              disabled={!canRunCloudSync || isSyncBusy}
              className="rounded-full border border-[#E8DED8] bg-white px-4 py-2 text-sm font-sans font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            >
              {preferences.uiLanguage === "zh" ? "退出登录" : "Sign out"}
            </button>
            <button
              type="button"
              onClick={handleClearSyncConfig}
              className="rounded-full border border-red-200 bg-white px-4 py-2 text-sm font-sans font-black text-red-700 transition-colors hover:bg-red-50 dark:border-red-800/30 dark:bg-gray-900 dark:text-red-300 dark:hover:bg-red-900/20"
            >
              {preferences.uiLanguage === "zh" ? "重置登录态" : "Reset session"}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void handleMergeSync()}
              disabled={!canRunCloudSync || isSyncBusy}
              className="rounded-[18px] bg-[#FBB929] px-4 py-3 text-sm font-sans font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00] disabled:opacity-50"
            >
              {preferences.uiLanguage === "zh" ? "立即同步" : "Sync now"}
            </button>
            <button
              type="button"
              onClick={() => void handleUploadLocalSnapshot()}
              disabled={!canRunCloudSync || isSyncBusy}
              className="rounded-[18px] border border-[#E8DED8] bg-white px-4 py-3 text-sm font-sans font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            >
              {preferences.uiLanguage === "zh"
                ? "用本机数据覆盖云端"
                : "Replace cloud with this device"}
            </button>
          </div>

          {syncRuntime.lastError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-sans text-red-700 dark:border-red-800/30 dark:bg-red-900/20 dark:text-red-300">
              {syncRuntime.lastError}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 dark:border-gray-700 dark:bg-gray-800">
      <div className="text-xs font-sans font-black uppercase tracking-wide text-[#7D746D] dark:text-gray-400">
        {label}
      </div>
      <div className="mt-2 break-words text-sm font-black text-[#2F2B28] dark:text-gray-100">
        {value}
      </div>
    </div>
  );
}
