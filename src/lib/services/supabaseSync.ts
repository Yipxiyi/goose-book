import {
  createClient,
  type RealtimeChannel,
  type Session,
  type SupabaseClient,
} from "@supabase/supabase-js";
import type {
  ApiProfile,
  NarrativeStylePreset,
  SyncProviderConfig,
  SyncedApiProfileMetadata,
  TokenUsageRecord,
  UserPreferences,
} from "@/types";
import { exportAppData, importAppData } from "@/lib/storage";
import {
  exportSettingsSnapshot,
  getApiProfiles,
  getDeletedApiProfileIds,
  importSettingsSnapshot,
  saveApiProfiles,
  saveDeletedApiProfileIds,
} from "@/lib/storage/localstorage";

type PersistedAppData = Awaited<ReturnType<typeof exportAppData>>;

interface RemoteSnapshotRow {
  user_id: string;
  snapshot: CloudSyncSnapshot;
  updated_at: string;
  snapshot_version: number;
}

let browserSyncClient: SupabaseClient | null = null;
let browserSyncClientKey = "";

export interface CloudSyncSnapshot {
  version: number;
  updatedAt: string;
  preferences: UserPreferences;
  apiProfiles: SyncedApiProfileMetadata[];
  deletedApiProfileIds?: string[];
  narrativeStylePresets: NarrativeStylePreset[];
  appData: PersistedAppData;
}

export interface SyncExecutionResult {
  snapshot: CloudSyncSnapshot;
  uploadedAt: string;
}

function sanitizeApiProfiles(profiles: ApiProfile[]): SyncedApiProfileMetadata[] {
  return profiles.map(({ apiKey, ...profile }) => ({
    ...profile,
    apiKeyConfigured: Boolean(apiKey),
  }));
}

function getStoryFreshness(story: {
  updatedAt?: string;
  lastReadAt?: string;
  createdAt: string;
}): string {
  return [story.updatedAt, story.lastReadAt, story.createdAt]
    .filter(Boolean)
    .sort()
    .at(-1)!;
}

function mergeByKey<T>(
  localItems: T[],
  remoteItems: T[],
  getKey: (item: T) => string,
  getFreshness: (item: T) => string
): T[] {
  const merged = new Map<string, T>();

  for (const item of localItems) {
    merged.set(getKey(item), item);
  }

  for (const incoming of remoteItems) {
    const key = getKey(incoming);
    const existing = merged.get(key);
    if (!existing || getFreshness(incoming) >= getFreshness(existing)) {
      merged.set(key, incoming);
    }
  }

  return [...merged.values()];
}

function mergeSettingsProfiles(
  localProfiles: ApiProfile[],
  remoteProfiles: SyncedApiProfileMetadata[],
  deletedProfileIds: string[]
): ApiProfile[] {
  const deletedIds = new Set(deletedProfileIds);
  const localById = new Map(localProfiles.map((profile) => [profile.id, profile]));
  const remoteActiveId =
    remoteProfiles.find(
      (profile) =>
        profile.isActive &&
        profile.apiKeyConfigured &&
        !deletedIds.has(profile.id)
    )?.id ?? null;

  const merged: ApiProfile[] = remoteProfiles
    .filter((remoteProfile) => !deletedIds.has(remoteProfile.id))
    .map((remoteProfile) => {
    const local = localById.get(remoteProfile.id);
    const apiKey = local?.apiKey ?? "";

    return {
      id: remoteProfile.id,
      name: remoteProfile.name,
      provider: remoteProfile.provider,
      endpoint: remoteProfile.endpoint,
      model: remoteProfile.model,
      maxTokens: remoteProfile.maxTokens,
      apiKey,
      isActive: Boolean(apiKey) && remoteProfile.id === remoteActiveId,
      lastTestedAt: local?.lastTestedAt ?? remoteProfile.lastTestedAt,
      lastTestStatus: local?.lastTestStatus ?? remoteProfile.lastTestStatus,
      createdAt: local?.createdAt ?? remoteProfile.createdAt,
      updatedAt:
        local && local.updatedAt > remoteProfile.updatedAt
          ? local.updatedAt
          : remoteProfile.updatedAt,
    };
    });

  for (const local of localProfiles) {
    if (!merged.some((profile) => profile.id === local.id)) {
      merged.push(local);
    }
  }

  return merged.sort((left, right) => left.createdAt.localeCompare(right.createdAt));
}

function getTokenUsageMergeKey(record: TokenUsageRecord): string {
  return [
    record.storyId ?? "global",
    record.layerLevel ?? "none",
    record.mode,
    record.model,
    record.createdAt,
    record.totalTokens,
  ].join(":");
}

export function createSupabaseSyncClient(config: SyncProviderConfig): SupabaseClient {
  const clientKey = `${config.projectUrl}|${config.publishableKey}`;
  const clientOptions = {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  };

  if (typeof window === "undefined") {
    return createClient(config.projectUrl, config.publishableKey, clientOptions);
  }

  if (!browserSyncClient || browserSyncClientKey !== clientKey) {
    browserSyncClient = createClient(
      config.projectUrl,
      config.publishableKey,
      clientOptions
    );
    browserSyncClientKey = clientKey;
  }

  return browserSyncClient;
}

export async function buildCloudSyncSnapshot(): Promise<CloudSyncSnapshot> {
  const [settings, appData] = await Promise.all([
    exportSettingsSnapshot(),
    exportAppData(),
  ]);
  const cloudSafeAppData: PersistedAppData = {
    ...appData,
    // Workspace memory is private manuscript context. Keep it local until a
    // dedicated zero-knowledge sync path exists.
    bookProjects: [],
    githubConnections: [],
    publications: [],
  };

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    preferences: settings.preferences,
    apiProfiles: sanitizeApiProfiles(settings.apiProfiles),
    deletedApiProfileIds: settings.deletedApiProfileIds,
    narrativeStylePresets: settings.narrativeStylePresets,
    appData: cloudSafeAppData,
  };
}

export async function requestMagicLink(
  config: SyncProviderConfig,
  email: string,
  redirectTo: string
): Promise<void> {
  const client = createSupabaseSyncClient(config);
  const { error } = await client.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: redirectTo,
    },
  });

  if (error) {
    throw error;
  }
}

export async function getSyncSession(
  config: SyncProviderConfig
): Promise<Session | null> {
  const client = createSupabaseSyncClient(config);
  const { data, error } = await client.auth.getSession();

  if (error) {
    throw error;
  }

  return data.session;
}

export async function signOutFromSync(config: SyncProviderConfig): Promise<void> {
  const client = createSupabaseSyncClient(config);
  const { error } = await client.auth.signOut();

  if (error) {
    throw error;
  }
}

export async function pullRemoteSnapshot(
  config: SyncProviderConfig
): Promise<CloudSyncSnapshot | null> {
  const client = createSupabaseSyncClient(config);
  const session = await getSyncSession(config);
  if (!session?.user) {
    throw new Error("Not signed in");
  }

  const { data, error } = await client
    .from(config.tableName)
    .select("user_id,snapshot,updated_at,snapshot_version")
    .eq("user_id", session.user.id)
    .maybeSingle<RemoteSnapshotRow>();

  if (error) {
    throw error;
  }

  return data?.snapshot ?? null;
}

export async function uploadLocalSnapshot(
  config: SyncProviderConfig
): Promise<SyncExecutionResult> {
  const snapshot = await buildCloudSyncSnapshot();
  const client = createSupabaseSyncClient(config);
  const session = await getSyncSession(config);
  if (!session?.user) {
    throw new Error("Not signed in");
  }

  const row: RemoteSnapshotRow = {
    user_id: session.user.id,
    snapshot,
    updated_at: snapshot.updatedAt,
    snapshot_version: snapshot.version,
  };

  const { error } = await client.from(config.tableName).upsert(row, {
    onConflict: "user_id",
  });

  if (error) {
    throw error;
  }

  return {
    snapshot,
    uploadedAt: snapshot.updatedAt,
  };
}

export async function mergeRemoteSnapshotIntoLocal(
  snapshot: CloudSyncSnapshot
): Promise<CloudSyncSnapshot> {
  const localAppData = await exportAppData();
  const localProfiles = await getApiProfiles();
  const deletedApiProfileIds = Array.from(
    new Set([
      ...getDeletedApiProfileIds(),
      ...(snapshot.deletedApiProfileIds ?? []),
    ])
  );

  const mergedAppData: PersistedAppData = {
    stories: mergeByKey(
      localAppData.stories,
      snapshot.appData.stories,
      (story) => story.id,
      getStoryFreshness
    ),
    history: mergeByKey(
      localAppData.history,
      snapshot.appData.history,
      (entry) => entry.storyId,
      (entry) => entry.visitedAt
    ),
    tokenUsage: mergeByKey(
      localAppData.tokenUsage,
      snapshot.appData.tokenUsage,
      getTokenUsageMergeKey,
      (entry) => entry.createdAt
    ).sort((left, right) => left.createdAt.localeCompare(right.createdAt)),
    journal: mergeByKey(
      localAppData.journal,
      snapshot.appData.journal,
      (entry) => entry.storyId,
      (entry) => entry.lastReadAt
    ),
    dailyCuriosities: mergeByKey(
      localAppData.dailyCuriosities,
      snapshot.appData.dailyCuriosities,
      (entry) => entry.id,
      (entry) => entry.generatedAt
    ),
    topicSubmissions: mergeByKey(
      localAppData.topicSubmissions,
      snapshot.appData.topicSubmissions,
      (entry) => entry.id,
      (entry) => entry.createdAt
    ),
    knowledgeGraphs: mergeByKey(
      localAppData.knowledgeGraphs,
      snapshot.appData.knowledgeGraphs,
      (entry) => entry.id,
      (entry) => entry.updatedAt
    ),
    learningPaths: mergeByKey(
      localAppData.learningPaths,
      snapshot.appData.learningPaths,
      (entry) => entry.id,
      (entry) => entry.updatedAt
    ),
    bookmarks: mergeByKey(
      localAppData.bookmarks,
      snapshot.appData.bookmarks ?? [],
      (entry) => entry.id,
      (entry) => entry.createdAt
    ),
    readingProgress: mergeByKey(
      localAppData.readingProgress,
      snapshot.appData.readingProgress ?? [],
      (entry) => `${entry.storyId}:${entry.layerLevel}`,
      (entry) => entry.updatedAt
    ),
    shelves: mergeByKey(
      localAppData.shelves,
      snapshot.appData.shelves ?? [],
      (entry) => entry.id,
      (entry) => entry.updatedAt
    ),
    bookProjects: mergeByKey(
      localAppData.bookProjects,
      snapshot.appData.bookProjects ?? [],
      (entry) => entry.id,
      (entry) => entry.updatedAt
    ),
    storyGraphCache: mergeByKey(
      localAppData.storyGraphCache,
      snapshot.appData.storyGraphCache ?? [],
      (entry) => entry.id,
      (entry) => entry.updatedAt
    ),
    dailyDriftState: mergeByKey(
      localAppData.dailyDriftState,
      snapshot.appData.dailyDriftState ?? [],
      (entry) => entry.id,
      (entry) => entry.updatedAt
    ),
    githubConnections: localAppData.githubConnections,
    publications: localAppData.publications,
  };

  await importSettingsSnapshot(
    {
      preferences: snapshot.preferences,
      deletedApiProfileIds,
      narrativeStylePresets: snapshot.narrativeStylePresets,
    },
    "merge"
  );
  await saveApiProfiles(
    mergeSettingsProfiles(localProfiles, snapshot.apiProfiles, deletedApiProfileIds)
  );
  saveDeletedApiProfileIds(deletedApiProfileIds);
  await importAppData(mergedAppData, "overwrite");

  return buildCloudSyncSnapshot();
}

export async function mergeAndUploadSnapshot(
  config: SyncProviderConfig
): Promise<SyncExecutionResult> {
  const remote = await pullRemoteSnapshot(config);
  if (!remote) {
    return uploadLocalSnapshot(config);
  }

  const mergedSnapshot = await mergeRemoteSnapshotIntoLocal(remote);
  const client = createSupabaseSyncClient(config);
  const session = await getSyncSession(config);
  if (!session?.user) {
    throw new Error("Not signed in");
  }

  const row: RemoteSnapshotRow = {
    user_id: session.user.id,
    snapshot: mergedSnapshot,
    updated_at: mergedSnapshot.updatedAt,
    snapshot_version: mergedSnapshot.version,
  };

  const { error } = await client.from(config.tableName).upsert(row, {
    onConflict: "user_id",
  });

  if (error) {
    throw error;
  }

  return {
    snapshot: mergedSnapshot,
    uploadedAt: mergedSnapshot.updatedAt,
  };
}

export async function subscribeToSnapshotChanges(
  config: SyncProviderConfig,
  onSnapshot: (snapshot: CloudSyncSnapshot) => void | Promise<void>
): Promise<() => Promise<void>> {
  const client = createSupabaseSyncClient(config);
  const session = await getSyncSession(config);
  if (!session?.user) {
    return async () => undefined;
  }

  const channel: RealtimeChannel = client
    .channel(`goose-book-sync:${session.user.id}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: config.tableName,
        filter: `user_id=eq.${session.user.id}`,
      },
      (payload) => {
        const row = payload.new as Partial<RemoteSnapshotRow> | undefined;
        if (row?.snapshot) {
          void onSnapshot(row.snapshot);
        }
      }
    );

  await channel.subscribe();

  return async () => {
    await client.removeChannel(channel);
  };
}
