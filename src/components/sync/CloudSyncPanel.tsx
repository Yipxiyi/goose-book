"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatedValue } from "@/components/shared/AnimatedValue";
import { getHostedSyncConfig } from "@/lib/config/hostedSync";
import {
  createSupabaseSyncClient,
  getSyncSession,
  mergeAndUploadSnapshot,
  mergeRemoteSnapshotIntoLocal,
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
import { useCloudSyncStore } from "@/lib/stores/cloudSyncStore";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";
import type { SyncRuntimeSnapshot } from "@/types";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}

const HOSTED_SYNC_CONFIG = getHostedSyncConfig();

function getCloudSyncRequestErrorMessage(
  error: unknown,
  lang: "zh" | "en"
): string {
  const message = extractCloudSyncErrorMessage(error);
  const isNetworkError =
    !message ||
    /^(?:\{\}|\[object Object\])$/.test(message) ||
    /failed to fetch|load failed|network|fetch failed|official cloud sync is temporarily unreachable|official cloud sync email delivery is temporarily unavailable|email address not authorized|error sending magic link email|email rate limit/i.test(
      message
    );

  if (isNetworkError) {
    return lang === "zh"
      ? "官方云同步邮件发送暂时不可用，可能是邮件服务未配置或限流。本机数据仍可正常使用，请稍后再试。"
      : "Official cloud sync email delivery is temporarily unavailable. Local data remains available on this device.";
  }

  return message;
}

function extractCloudSyncErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message.trim();
  }

  if (typeof error === "string") {
    return error.trim();
  }

  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    for (const key of ["message", "msg", "error_description", "error"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
    }
  }

  return "";
}

async function requestHostedMagicLink(email: string): Promise<void> {
  const response = await fetch("/api/sync/magic-link", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      email,
      redirectTo: "/profile?sync=callback",
    }),
  });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      extractCloudSyncErrorMessage(payload) || "Failed to send sign-in link"
    );
  }
}

export function CloudSyncPanel() {
  const {
    loadPreferences,
    preferences,
    refreshStorageMode,
    setUserProfile,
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
  const [displayNameDraft, setDisplayNameDraft] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const setCloudSyncState = useCloudSyncStore(
    (state) => state.setCloudSyncState
  );
  const autoSyncUserRef = useRef<string | null>(null);
  const resolvedDisplayName =
    preferences.profile.displayName.trim() ||
    syncRuntime.userEmail ||
    (preferences.uiLanguage === "zh" ? "本地读者" : "Local reader");

  const hasSyncConfig = Boolean(
    HOSTED_SYNC_CONFIG.projectUrl.trim() &&
      HOSTED_SYNC_CONFIG.publishableKey.trim()
  );
  const isCloudSyncSelected = preferences.syncMode === "cloud";
  const canRunCloudSync =
    hasSyncConfig &&
    isCloudSyncSelected &&
    syncRuntime.status === "authenticated";
  const isAuthenticated = syncRuntime.status === "authenticated";
  const hasSignedInUser = isAuthenticated || Boolean(syncRuntime.userEmail);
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

  useEffect(() => {
    setDisplayNameDraft(preferences.profile.displayName);
  }, [preferences.profile.displayName]);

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

  const runMergeSync = useCallback(async () => {
    if (!hasSyncConfig) {
      return;
    }

    setIsSyncBusy(true);
    setCloudSyncState({
      phase: "syncing",
      isScheduled: false,
      isSyncing: true,
      lastError: undefined,
      lastReason: "manual merge sync",
    });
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
      setCloudSyncState({
        phase: "idle",
        isSyncing: false,
        lastSyncedAt: result.uploadedAt,
        userEmail: session?.user.email ?? session?.user.id,
        lastError: undefined,
      });
      if (preferences.syncMode !== "cloud") {
        setSyncMode("cloud");
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Cloud sync failed";
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError: message,
      });
      setSyncRuntime(failedRuntime);
      setCloudSyncState({
        phase: "error",
        isSyncing: false,
        lastError: message,
      });
    } finally {
      setIsSyncBusy(false);
    }
  }, [
    hasSyncConfig,
    preferences.syncMode,
    refreshAfterSync,
    setCloudSyncState,
    setSyncMode,
  ]);

  const handleAuthenticatedSession = useCallback(
    async (session: Awaited<ReturnType<typeof getSyncSession>>) => {
      if (!hasSyncConfig || !session?.user) {
        return;
      }

      setSyncMode("cloud");
      const nextRuntime = saveSyncRuntimeSnapshot({
        status: "authenticated",
        userEmail: session.user.email ?? session.user.id,
        lastError: undefined,
      });
      setSyncRuntime(nextRuntime);

      if (autoSyncUserRef.current === session.user.id) {
        return;
      }

      autoSyncUserRef.current = session.user.id;
      await runMergeSync();
    },
    [hasSyncConfig, runMergeSync, setSyncMode]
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

    let disposed = false;

    void getSyncSession(HOSTED_SYNC_CONFIG)
      .then((session) => {
        if (disposed) {
          return;
        }
        void handleAuthenticatedSession(session);
      })
      .catch(() => undefined);

    return () => {
      disposed = true;
    };
  }, [handleAuthenticatedSession, hasSyncConfig]);

  useEffect(() => {
    if (!hasSyncConfig) {
      return;
    }

    const client = createSupabaseSyncClient(HOSTED_SYNC_CONFIG);
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
        window.setTimeout(() => {
          void handleAuthenticatedSession(session);
        }, 0);
      }

      if (event === "SIGNED_OUT") {
        autoSyncUserRef.current = null;
        clearSyncRuntimeSnapshot();
        setSyncRuntime({ status: "ready" });
        setSyncMode("local");
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [handleAuthenticatedSession, hasSyncConfig, setSyncMode]);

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
      await requestHostedMagicLink(email);
      setMagicLinkSentTo(email);
    } catch (error) {
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError: getCloudSyncRequestErrorMessage(
          error,
          preferences.uiLanguage
        ),
      });
      setSyncRuntime(failedRuntime);
    } finally {
      setIsSyncBusy(false);
    }
  };

  const handleUploadLocalSnapshot = async () => {
    setIsSyncBusy(true);
    setCloudSyncState({
      phase: "syncing",
      isScheduled: false,
      isSyncing: true,
      lastError: undefined,
      lastReason: "manual upload sync",
    });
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
      setCloudSyncState({
        phase: "idle",
        isSyncing: false,
        lastSyncedAt: result.uploadedAt,
        userEmail: session?.user.email ?? session?.user.id,
        lastError: undefined,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Cloud sync failed";
      const failedRuntime = saveSyncRuntimeSnapshot({
        status: "error",
        lastError: message,
      });
      setSyncRuntime(failedRuntime);
      setCloudSyncState({
        phase: "error",
        isSyncing: false,
        lastError: message,
      });
    } finally {
      setIsSyncBusy(false);
    }
  };

  const handleMergeSync = async () => {
    await runMergeSync();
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

  const handleSaveDisplayName = () => {
    setUserProfile({ displayName: displayNameDraft.trim() });
    setProfileMessage(
      preferences.uiLanguage === "zh" ? "昵称已保存。" : "Name saved."
    );
  };

  const handleAvatarChange = (file: File | undefined) => {
    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setProfileMessage(
        preferences.uiLanguage === "zh"
          ? "请选择图片文件。"
          : "Choose an image file."
      );
      return;
    }

    if (file.size > 512 * 1024) {
      setProfileMessage(
        preferences.uiLanguage === "zh"
          ? "头像图片需要小于 512KB。"
          : "Avatar image must be smaller than 512KB."
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result.startsWith("data:image/")) {
        setProfileMessage(
          preferences.uiLanguage === "zh"
            ? "无法读取这个头像文件。"
            : "This avatar file could not be read."
        );
        return;
      }

      setUserProfile({ avatarDataUrl: result });
      setProfileMessage(
        preferences.uiLanguage === "zh" ? "头像已保存。" : "Avatar saved."
      );
    };
    reader.onerror = () => {
      setProfileMessage(
        preferences.uiLanguage === "zh"
          ? "无法读取这个头像文件。"
          : "This avatar file could not be read."
      );
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid gap-6">
      <section className="rounded-[28px] border border-[#E8DED8] bg-white p-6 shadow-[0_18px_48px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900 sm:p-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-sans text-sm font-black uppercase tracking-wide text-[#E89B00]">
              {preferences.uiLanguage === "zh" ? "个人中心" : "Personal center"}
            </p>
            <h1 className="mt-2 font-sans text-3xl font-black text-[#2F2B28] dark:text-gray-100 sm:text-4xl">
              {preferences.uiLanguage === "zh"
                ? "Goose Book 数据管理"
                : "Goose Book Data Management"}
            </h1>
            <p className="mt-3 max-w-2xl font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
              {preferences.uiLanguage === "zh"
                ? "默认保持本地运行。需要跨设备阅读时，可以在这里登录 Goose Book 官方云同步，故事、进度、收藏和设置会通过官方服务同步。"
                : "Goose Book stays local by default. Sign in here when you want official cloud sync for stories, progress, favorites, and settings across devices."}
            </p>
          </div>
          <span className="w-fit rounded-full bg-[#F6F1EE] px-3 py-1 text-xs font-sans font-black text-[#2F2B28] dark:bg-gray-800 dark:text-gray-100">
            {syncStatusLabel}
          </span>
        </div>

        <div className="grid gap-4">
          <div className="rounded-[22px] border border-[#E8DED8] bg-[#F6F1EE] p-4 dark:border-gray-700 dark:bg-gray-800">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#E8DED8] bg-white bg-cover bg-center text-xl font-black text-[#E89B00] shadow-sm dark:border-gray-700 dark:bg-gray-900"
                  style={
                    preferences.profile.avatarDataUrl
                      ? {
                          backgroundImage: `url(${preferences.profile.avatarDataUrl})`,
                        }
                      : undefined
                  }
                  aria-label={
                    preferences.uiLanguage === "zh" ? "用户头像" : "User avatar"
                  }
                >
                  {!preferences.profile.avatarDataUrl &&
                    resolvedDisplayName.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <div className="text-sm font-black text-[#2F2B28] dark:text-gray-100">
                    {resolvedDisplayName}
                  </div>
                  <div className="mt-1 text-sm leading-6 text-[#7D746D] dark:text-gray-400">
                    {preferences.uiLanguage === "zh"
                      ? "昵称和头像会保存在本地；登录云同步后，也会随数据快照同步。"
                      : "Your name and avatar are saved locally and sync with your cloud snapshot after sign-in."}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:min-w-80">
                <input
                  type="text"
                  value={displayNameDraft}
                  onChange={(event) =>
                    setDisplayNameDraft(event.target.value.slice(0, 32))
                  }
                  placeholder={
                    preferences.uiLanguage === "zh"
                      ? "输入昵称"
                      : "Enter display name"
                  }
                  className="rounded-full border border-[#E8DED8] bg-white px-4 py-2.5 text-sm font-sans text-[#2F2B28] outline-none transition-colors placeholder:text-[#B4AAA2] focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSaveDisplayName}
                    className="rounded-full bg-[#FBB929] px-4 py-2 text-sm font-sans font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00]"
                  >
                    {preferences.uiLanguage === "zh" ? "保存昵称" : "Save name"}
                  </button>
                  <label className="cursor-pointer rounded-full border border-[#E8DED8] bg-white px-4 py-2 text-sm font-sans font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
                    {preferences.uiLanguage === "zh" ? "更换头像" : "Change avatar"}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(event) => {
                        handleAvatarChange(event.target.files?.[0]);
                        event.currentTarget.value = "";
                      }}
                    />
                  </label>
                  {preferences.profile.avatarDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserProfile({ avatarDataUrl: undefined });
                        setProfileMessage(
                          preferences.uiLanguage === "zh"
                            ? "头像已移除。"
                            : "Avatar removed."
                        );
                      }}
                      className="rounded-full border border-red-200 bg-white px-4 py-2 text-sm font-sans font-black text-red-700 transition-colors hover:bg-red-50 dark:border-red-800/30 dark:bg-gray-900 dark:text-red-300 dark:hover:bg-red-900/20"
                    >
                      {preferences.uiLanguage === "zh"
                        ? "移除头像"
                        : "Remove avatar"}
                    </button>
                  )}
                </div>
                {profileMessage && (
                  <div className="text-xs font-sans font-bold text-[#7D746D] dark:text-gray-400">
                    {profileMessage}
                  </div>
                )}
              </div>
            </div>
          </div>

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

          {isCloudSyncSelected && !hasSyncConfig && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 font-sans text-sm leading-6 text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">
              <div className="font-black">
                {preferences.uiLanguage === "zh"
                  ? "官方云同步暂不可用。"
                  : "Official cloud sync is temporarily unavailable."}
              </div>
              <div className="mt-1">
                {preferences.uiLanguage === "zh"
                  ? "请稍后再尝试邮箱登录；现在你仍可以继续使用本地数据。"
                  : "Try email sign-in again later. Your local data still works on this device."}
              </div>
            </div>
          )}

          {isCloudSyncSelected && (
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
          )}

          {isCloudSyncSelected && hasSyncConfig && !hasSignedInUser && (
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
                    preferences.syncMode !== "cloud" ||
                    !hasSyncConfig ||
                    isSyncBusy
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
          )}

          {isCloudSyncSelected && (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void handleSyncSignOut()}
              disabled={!hasSyncConfig || !hasSignedInUser || isSyncBusy}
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
          )}

          {isCloudSyncSelected && (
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
          )}

          {isCloudSyncSelected && syncRuntime.lastError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-sans text-red-700 dark:border-red-800/30 dark:bg-red-900/20 dark:text-red-300">
              {syncRuntime.lastError}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-[24px] border border-[#E8DED8] bg-white p-5 shadow-[0_16px_36px_rgba(47,43,40,0.08)] dark:border-gray-700 dark:bg-gray-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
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
            className={`w-fit rounded-full px-3 py-1 text-xs font-sans font-black ${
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

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => void handleInstallApp()}
            disabled={!installPromptEvent || isStandalone}
            className="w-full rounded-2xl bg-[#FBB929] px-4 py-3 text-sm font-sans font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00] disabled:opacity-50"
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
            className="w-full rounded-2xl border border-[#E8DED8] bg-white px-4 py-3 text-center text-sm font-sans font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            {preferences.uiLanguage === "zh"
              ? "查看离线页"
              : "Open offline page"}
          </a>
        </div>

        <PwaAvailabilityNote
          installPromptEvent={installPromptEvent}
          isStandalone={isStandalone}
          lang={preferences.uiLanguage}
        />
      </section>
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
        <AnimatedValue value={value} />
      </div>
    </div>
  );
}

function PwaAvailabilityNote({
  installPromptEvent,
  isStandalone,
  lang,
}: {
  installPromptEvent: BeforeInstallPromptEvent | null;
  isStandalone: boolean;
  lang: "zh" | "en";
}) {
  const installText = isStandalone
    ? lang === "zh"
      ? "已作为独立应用安装。"
      : "Installed as a standalone app."
    : installPromptEvent
    ? lang === "zh"
      ? "当前浏览器已满足安装条件，可以直接安装。"
      : "This browser is installable right now."
    : lang === "zh"
    ? "如果浏览器没有显示安装按钮，也可以通过浏览器菜单添加到主屏幕。"
    : "If the browser does not show an install button, use Add to Home Screen from the browser menu.";

  const offlineText =
    lang === "zh"
      ? "离线时不会发起新的故事生成，已缓存故事仍可阅读。"
      : "New story generation is paused while offline; cached stories remain readable.";

  return (
    <div className="mt-4 rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm leading-6 text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
      <div>{installText}</div>
      <div className="mt-1">{offlineText}</div>
    </div>
  );
}
