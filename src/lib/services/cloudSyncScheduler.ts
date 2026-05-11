import { getHostedSyncConfig } from "@/lib/config/hostedSync";
import {
  createSupabaseSyncClient,
  getSyncSession,
  mergeAndUploadSnapshot,
  uploadLocalSnapshot,
} from "@/lib/services/supabaseSync";
import {
  clearSyncRuntimeSnapshot,
  savePreferences,
  saveSyncRuntimeSnapshot,
} from "@/lib/storage/localstorage";
import {
  useCloudSyncStore,
  type CloudSyncUiPatch,
} from "@/lib/stores/cloudSyncStore";

type SyncMode = "merge" | "upload";
type SyncCallback = () => void | Promise<void>;

const DEBOUNCE_MS = 6000;
const MIN_UPLOAD_INTERVAL_MS = 30000;
const HOSTED_SYNC_CONFIG = getHostedSyncConfig();

const syncCallbacks = new Set<SyncCallback>();
let isStarted = false;
let isRunning = false;
let hasPendingRun = false;
let pendingMode: SyncMode = "upload";
let pendingReason = "";
let debounceTimer: number | undefined;
let authSubscription: { unsubscribe: () => void } | undefined;
let lastUploadStartedAt = 0;

function canUseBrowser(): boolean {
  return typeof window !== "undefined";
}

function hasSyncConfig(): boolean {
  return Boolean(
    HOSTED_SYNC_CONFIG.projectUrl.trim() &&
      HOSTED_SYNC_CONFIG.publishableKey.trim()
  );
}

function updateSyncState(state: CloudSyncUiPatch) {
  useCloudSyncStore.getState().setCloudSyncState(state);
}

function shouldRunSync(): boolean {
  if (!canUseBrowser() || !hasSyncConfig()) {
    return false;
  }

  const storedPreferences = window.localStorage.getItem("goose-book-preferences");
  if (!storedPreferences) {
    return false;
  }

  try {
    const preferences = JSON.parse(storedPreferences) as { syncMode?: string };
    return preferences.syncMode === "cloud";
  } catch {
    return false;
  }
}

function notifySynced() {
  for (const callback of syncCallbacks) {
    void callback();
  }
}

async function runQueuedSync() {
  if (!shouldRunSync()) {
    updateSyncState({
      phase: "idle",
      isScheduled: false,
      isSyncing: false,
    });
    return;
  }

  if (!window.navigator.onLine) {
    hasPendingRun = true;
    updateSyncState({
      phase: "offline",
      isScheduled: true,
      isSyncing: false,
      lastReason: pendingReason,
    });
    return;
  }

  if (isRunning) {
    hasPendingRun = true;
    return;
  }

  const mode = pendingMode;
  hasPendingRun = false;
  isRunning = true;
  if (mode === "upload") {
    lastUploadStartedAt = Date.now();
  }
  updateSyncState({
    phase: "syncing",
    isScheduled: false,
    isSyncing: true,
    lastError: undefined,
    lastReason: pendingReason,
  });

  try {
    const session = await getSyncSession(HOSTED_SYNC_CONFIG);
    if (!session?.user) {
      updateSyncState({
        phase: "idle",
        isScheduled: false,
        isSyncing: false,
        userEmail: undefined,
      });
      return;
    }

    const result =
      mode === "merge"
        ? await mergeAndUploadSnapshot(HOSTED_SYNC_CONFIG)
        : await uploadLocalSnapshot(HOSTED_SYNC_CONFIG);
    saveSyncRuntimeSnapshot({
      status: "authenticated",
      userEmail: session.user.email ?? session.user.id,
      lastSyncedAt: result.uploadedAt,
      lastError: undefined,
    });
    updateSyncState({
      phase: "idle",
      isScheduled: false,
      isSyncing: false,
      userEmail: session.user.email ?? session.user.id,
      lastSyncedAt: result.uploadedAt,
      lastError: undefined,
    });
    notifySynced();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Cloud sync failed";
    saveSyncRuntimeSnapshot({
      status: "error",
      lastError: message,
    });
    updateSyncState({
      phase: "error",
      isScheduled: false,
      isSyncing: false,
      lastError: message,
    });
  } finally {
    isRunning = false;
    if (hasPendingRun) {
      queueCloudSync("pending changes", { debounceMs: 500 });
    }
  }
}

export function queueCloudSync(
  reason: string,
  options: {
    debounceMs?: number;
    immediate?: boolean;
    mode?: SyncMode;
  } = {}
) {
  if (!canUseBrowser() || !hasSyncConfig()) {
    return;
  }

  pendingReason = reason;
  pendingMode = options.mode ?? "upload";
  if (options.mode === "merge") {
    pendingMode = "merge";
  }

  if (!shouldRunSync()) {
    return;
  }

  if (!window.navigator.onLine) {
    hasPendingRun = true;
    updateSyncState({
      phase: "offline",
      isScheduled: true,
      isSyncing: false,
      lastReason: reason,
    });
    return;
  }

  if (debounceTimer) {
    window.clearTimeout(debounceTimer);
  }

  const requestedDelay = options.immediate ? 0 : options.debounceMs ?? DEBOUNCE_MS;
  const intervalDelay =
    pendingMode === "upload"
      ? Math.max(0, MIN_UPLOAD_INTERVAL_MS - (Date.now() - lastUploadStartedAt))
      : 0;
  const delay = options.immediate ? requestedDelay : Math.max(requestedDelay, intervalDelay);

  updateSyncState({
    phase: options.immediate ? "syncing" : "scheduled",
    isScheduled: !options.immediate,
    isSyncing: false,
    lastReason: reason,
  });

  debounceTimer = window.setTimeout(
    () => void runQueuedSync(),
    delay
  );
}

export function startCloudSyncScheduler(callback?: SyncCallback): () => void {
  if (callback) {
    syncCallbacks.add(callback);
  }

  if (!canUseBrowser() || !hasSyncConfig()) {
    return () => {
      if (callback) {
        syncCallbacks.delete(callback);
      }
    };
  }

  if (!isStarted) {
    isStarted = true;
    const client = createSupabaseSyncClient(HOSTED_SYNC_CONFIG);
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      window.setTimeout(() => {
        if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
          if (!session?.user) {
            return;
          }

          savePreferences({ syncMode: "cloud" });
          saveSyncRuntimeSnapshot({
            status: "authenticated",
            userEmail: session.user.email ?? session.user.id,
            lastError: undefined,
          });
          updateSyncState({
            phase: "idle",
            isSyncing: false,
            userEmail: session.user.email ?? session.user.id,
            lastError: undefined,
          });
          queueCloudSync("auth session", {
            immediate: true,
            mode: "merge",
          });
        }

        if (event === "SIGNED_OUT") {
          clearSyncRuntimeSnapshot();
          savePreferences({ syncMode: "local" });
          updateSyncState({
            phase: "idle",
            isSyncing: false,
            isScheduled: false,
            userEmail: undefined,
          });
        }
      }, 0);
    });
    authSubscription = subscription;

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
  }

  return () => {
    if (callback) {
      syncCallbacks.delete(callback);
    }
  };
}

function handleOnline() {
  if (hasPendingRun) {
    queueCloudSync("back online", { debounceMs: 500 });
  }
}

function handleOffline() {
  updateSyncState({
    phase: "offline",
    isSyncing: false,
    isScheduled: hasPendingRun,
  });
}

export function stopCloudSyncScheduler() {
  if (debounceTimer) {
    window.clearTimeout(debounceTimer);
  }
  authSubscription?.unsubscribe();
  authSubscription = undefined;
  if (canUseBrowser()) {
    window.removeEventListener("online", handleOnline);
    window.removeEventListener("offline", handleOffline);
  }
  isStarted = false;
}
