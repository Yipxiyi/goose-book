import { openDB, type IDBPDatabase } from "idb";
import type {
  CuriosityJournalEntry,
  DailyCuriosity,
  BookProject,
  KnowledgeGraphSnapshot,
  LearningPath,
  ReadingHistoryEntry,
  DailyDriftState,
  GitHubConnection,
  GitHubPublicationRecord,
  StoryBookmark,
  StoryGraphCacheEntry,
  StoryReadingProgress,
  StoryShelf,
  StorageMode,
  Story,
  TopicSubmission,
  TokenUsageRecord,
} from "@/types";

const DB_NAME = "goose-book";
const DB_VERSION = 9;
const LOCAL_STORAGE_KEY = "goose-book-app-data";

interface PersistedAppData {
  stories: Story[];
  history: ReadingHistoryEntry[];
  tokenUsage: TokenUsageRecord[];
  journal: CuriosityJournalEntry[];
  dailyCuriosities: DailyCuriosity[];
  topicSubmissions: TopicSubmission[];
  knowledgeGraphs: KnowledgeGraphSnapshot[];
  learningPaths: LearningPath[];
  bookmarks: StoryBookmark[];
  readingProgress: StoryReadingProgress[];
  shelves: StoryShelf[];
  bookProjects: BookProject[];
  storyGraphCache: StoryGraphCacheEntry[];
  dailyDriftState: DailyDriftState[];
  githubConnections: GitHubConnection[];
  publications: GitHubPublicationRecord[];
}

type GooseBookDatabase = IDBPDatabase<unknown>;

const EMPTY_DATA: PersistedAppData = {
  stories: [],
  history: [],
  tokenUsage: [],
  journal: [],
  dailyCuriosities: [],
  topicSubmissions: [],
  knowledgeGraphs: [],
  learningPaths: [],
  bookmarks: [],
  readingProgress: [],
  shelves: [],
  bookProjects: [],
  storyGraphCache: [],
  dailyDriftState: [],
  githubConnections: [],
  publications: [],
};

let dbInstance: GooseBookDatabase | null = null;
let resolvedStorageMode: StorageMode | null = null;
let memoryData: PersistedAppData = { ...EMPTY_DATA };

function canUseLocalStorage(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const probeKey = "__goose-book-storage__";
    localStorage.setItem(probeKey, "1");
    localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

async function getDB(): Promise<GooseBookDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db, _oldVersion, _newVersion, transaction) {
      const storyStore = db.objectStoreNames.contains("stories")
        ? transaction.objectStore("stories")
        : db.createObjectStore("stories", { keyPath: "id" });
      if (!storyStore.indexNames.contains("by-createdAt")) {
        storyStore.createIndex("by-createdAt", "createdAt");
      }
      if (!storyStore.indexNames.contains("by-language")) {
        storyStore.createIndex("by-language", "language");
      }
      if (!storyStore.indexNames.contains("by-favorited")) {
        storyStore.createIndex("by-favorited", "isFavorited");
      }

      const historyStore = db.objectStoreNames.contains("history")
        ? transaction.objectStore("history")
        : db.createObjectStore("history", {
            keyPath: "storyId",
          });
      if (!historyStore.indexNames.contains("by-visitedAt")) {
        historyStore.createIndex("by-visitedAt", "visitedAt");
      }

      const tokenStore = db.objectStoreNames.contains("tokenUsage")
        ? transaction.objectStore("tokenUsage")
        : db.createObjectStore("tokenUsage", {
            keyPath: "id",
            autoIncrement: true,
          });
      if (!tokenStore.indexNames.contains("by-createdAt")) {
        tokenStore.createIndex("by-createdAt", "createdAt");
      }
      if (!tokenStore.indexNames.contains("by-storyId")) {
        tokenStore.createIndex("by-storyId", "storyId");
      }

      if (!db.objectStoreNames.contains("curiosityPaths")) {
        db.createObjectStore("curiosityPaths", { keyPath: "id" });
      }

      const journalStore = db.objectStoreNames.contains("journal")
        ? transaction.objectStore("journal")
        : db.createObjectStore("journal", { keyPath: "storyId" });
      if (!journalStore.indexNames.contains("by-createdAt")) {
        journalStore.createIndex("by-createdAt", "createdAt");
      }

      const dailyStore = db.objectStoreNames.contains("dailyCuriosities")
        ? transaction.objectStore("dailyCuriosities")
        : db.createObjectStore("dailyCuriosities", {
            keyPath: "id",
          });
      if (!dailyStore.indexNames.contains("by-date")) {
        dailyStore.createIndex("by-date", "date");
      }

      const submissionStore = db.objectStoreNames.contains("topicSubmissions")
        ? transaction.objectStore("topicSubmissions")
        : db.createObjectStore("topicSubmissions", {
            keyPath: "id",
          });
      if (!submissionStore.indexNames.contains("by-createdAt")) {
        submissionStore.createIndex("by-createdAt", "createdAt");
      }

      const graphStore = db.objectStoreNames.contains("knowledgeGraphs")
        ? transaction.objectStore("knowledgeGraphs")
        : db.createObjectStore("knowledgeGraphs", {
            keyPath: "id",
          });
      if (!graphStore.indexNames.contains("by-updatedAt")) {
        graphStore.createIndex("by-updatedAt", "updatedAt");
      }

      const pathStore = db.objectStoreNames.contains("learningPaths")
        ? transaction.objectStore("learningPaths")
        : db.createObjectStore("learningPaths", {
            keyPath: "id",
          });
      if (!pathStore.indexNames.contains("by-updatedAt")) {
        pathStore.createIndex("by-updatedAt", "updatedAt");
      }

      const bookmarkStore = db.objectStoreNames.contains("bookmarks")
        ? transaction.objectStore("bookmarks")
        : db.createObjectStore("bookmarks", {
            keyPath: "id",
          });
      if (!bookmarkStore.indexNames.contains("by-storyId")) {
        bookmarkStore.createIndex("by-storyId", "storyId");
      }
      if (!bookmarkStore.indexNames.contains("by-createdAt")) {
        bookmarkStore.createIndex("by-createdAt", "createdAt");
      }

      const progressStore = db.objectStoreNames.contains("readingProgress")
        ? transaction.objectStore("readingProgress")
        : db.createObjectStore("readingProgress", {
            keyPath: ["storyId", "layerLevel"],
          });
      if (!progressStore.indexNames.contains("by-storyId")) {
        progressStore.createIndex("by-storyId", "storyId");
      }
      if (!progressStore.indexNames.contains("by-updatedAt")) {
        progressStore.createIndex("by-updatedAt", "updatedAt");
      }

      const shelfStore = db.objectStoreNames.contains("shelves")
        ? transaction.objectStore("shelves")
        : db.createObjectStore("shelves", {
            keyPath: "id",
          });
      if (!shelfStore.indexNames.contains("by-updatedAt")) {
        shelfStore.createIndex("by-updatedAt", "updatedAt");
      }

      const storyGraphStore = db.objectStoreNames.contains("storyGraphCache")
        ? transaction.objectStore("storyGraphCache")
        : db.createObjectStore("storyGraphCache", {
            keyPath: "id",
          });
      if (!storyGraphStore.indexNames.contains("by-updatedAt")) {
        storyGraphStore.createIndex("by-updatedAt", "updatedAt");
      }

      const bookProjectStore = db.objectStoreNames.contains("bookProjects")
        ? transaction.objectStore("bookProjects")
        : db.createObjectStore("bookProjects", {
            keyPath: "id",
          });
      if (!bookProjectStore.indexNames.contains("by-updatedAt")) {
        bookProjectStore.createIndex("by-updatedAt", "updatedAt");
      }
      if (!bookProjectStore.indexNames.contains("by-createdAt")) {
        bookProjectStore.createIndex("by-createdAt", "createdAt");
      }

      const driftStore = db.objectStoreNames.contains("dailyDriftState")
        ? transaction.objectStore("dailyDriftState")
        : db.createObjectStore("dailyDriftState", {
            keyPath: "id",
          });
      if (!driftStore.indexNames.contains("by-date")) {
        driftStore.createIndex("by-date", "date");
      }

      const githubConnectionStore = db.objectStoreNames.contains(
        "githubConnections"
      )
        ? transaction.objectStore("githubConnections")
        : db.createObjectStore("githubConnections", {
            keyPath: "provider",
          });
      if (!githubConnectionStore.indexNames.contains("by-updatedAt")) {
        githubConnectionStore.createIndex("by-updatedAt", "updatedAt");
      }

      const publicationStore = db.objectStoreNames.contains("publications")
        ? transaction.objectStore("publications")
        : db.createObjectStore("publications", {
            keyPath: "id",
          });
      if (!publicationStore.indexNames.contains("by-updatedAt")) {
        publicationStore.createIndex("by-updatedAt", "updatedAt");
      }
      if (!publicationStore.indexNames.contains("by-shareId")) {
        publicationStore.createIndex("by-shareId", "shareId", { unique: true });
      }
      if (!publicationStore.indexNames.contains("by-localStoryId")) {
        publicationStore.createIndex("by-localStoryId", "localStoryId");
      }
      if (!publicationStore.indexNames.contains("by-localBookProjectId")) {
        publicationStore.createIndex("by-localBookProjectId", "localBookProjectId");
      }
    },
  });

  return dbInstance;
}

function getLocalData(): PersistedAppData {
  if (!canUseLocalStorage()) {
    return { ...EMPTY_DATA };
  }

  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!stored) {
      return { ...EMPTY_DATA };
    }

    const parsed = JSON.parse(stored) as Partial<PersistedAppData>;
    return {
      stories: parsed.stories ?? [],
      history: parsed.history ?? [],
      tokenUsage: parsed.tokenUsage ?? [],
      journal: parsed.journal ?? [],
      dailyCuriosities: parsed.dailyCuriosities ?? [],
      topicSubmissions: parsed.topicSubmissions ?? [],
      knowledgeGraphs: parsed.knowledgeGraphs ?? [],
      learningPaths: parsed.learningPaths ?? [],
      bookmarks: parsed.bookmarks ?? [],
      readingProgress: parsed.readingProgress ?? [],
      shelves: parsed.shelves ?? [],
      bookProjects: parsed.bookProjects ?? [],
      storyGraphCache: parsed.storyGraphCache ?? [],
      dailyDriftState: parsed.dailyDriftState ?? [],
      githubConnections: parsed.githubConnections ?? [],
      publications: parsed.publications ?? [],
    };
  } catch {
    return { ...EMPTY_DATA };
  }
}

function setLocalData(data: PersistedAppData): void {
  if (!canUseLocalStorage()) {
    return;
  }

  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
}

async function readAllFromMode(mode: StorageMode): Promise<PersistedAppData> {
  if (mode === "indexeddb") {
    const db = await getDB();
    const [
      stories,
      history,
      tokenUsage,
      journal,
      dailyCuriosities,
      topicSubmissions,
      knowledgeGraphs,
      learningPaths,
      bookmarks,
      readingProgress,
      shelves,
      storyGraphCache,
      bookProjects,
      dailyDriftState,
      githubConnections,
      publications,
    ] = await Promise.all([
      db.getAllFromIndex("stories", "by-createdAt"),
      db.getAllFromIndex("history", "by-visitedAt"),
      db.getAllFromIndex("tokenUsage", "by-createdAt"),
      db.getAllFromIndex("journal", "by-createdAt"),
      db.getAllFromIndex("dailyCuriosities", "by-date"),
      db.getAllFromIndex("topicSubmissions", "by-createdAt"),
      db.getAllFromIndex("knowledgeGraphs", "by-updatedAt"),
      db.getAllFromIndex("learningPaths", "by-updatedAt"),
      db.getAllFromIndex("bookmarks", "by-createdAt"),
      db.getAllFromIndex("readingProgress", "by-updatedAt"),
      db.getAllFromIndex("shelves", "by-updatedAt"),
      db.getAllFromIndex("storyGraphCache", "by-updatedAt"),
      db.getAllFromIndex("bookProjects", "by-updatedAt"),
      db.getAllFromIndex("dailyDriftState", "by-date"),
      db.getAllFromIndex("githubConnections", "by-updatedAt"),
      db.getAllFromIndex("publications", "by-updatedAt"),
    ]);

    return {
      stories: stories as Story[],
      history: history as ReadingHistoryEntry[],
      tokenUsage: tokenUsage as TokenUsageRecord[],
      journal: journal as CuriosityJournalEntry[],
      dailyCuriosities: dailyCuriosities as DailyCuriosity[],
      topicSubmissions: topicSubmissions as TopicSubmission[],
      knowledgeGraphs: knowledgeGraphs as KnowledgeGraphSnapshot[],
      learningPaths: learningPaths as LearningPath[],
      bookmarks: bookmarks as StoryBookmark[],
      readingProgress: readingProgress as StoryReadingProgress[],
      shelves: shelves as StoryShelf[],
      storyGraphCache: storyGraphCache as StoryGraphCacheEntry[],
      bookProjects: bookProjects as BookProject[],
      dailyDriftState: dailyDriftState as DailyDriftState[],
      githubConnections: githubConnections as GitHubConnection[],
      publications: publications as GitHubPublicationRecord[],
    };
  }

  if (mode === "localstorage") {
    return getLocalData();
  }

  return memoryData;
}

async function writeAllToMode(
  mode: StorageMode,
  data: PersistedAppData
): Promise<void> {
  if (mode === "indexeddb") {
    const db = await getDB();
    const tx = db.transaction(
      [
        "stories",
        "history",
        "tokenUsage",
        "journal",
        "dailyCuriosities",
        "topicSubmissions",
        "knowledgeGraphs",
        "learningPaths",
        "bookmarks",
        "readingProgress",
        "shelves",
        "storyGraphCache",
        "bookProjects",
        "dailyDriftState",
        "githubConnections",
        "publications",
      ],
      "readwrite"
    );
    await Promise.all([
      tx.objectStore("stories").clear(),
      tx.objectStore("history").clear(),
      tx.objectStore("tokenUsage").clear(),
      tx.objectStore("journal").clear(),
      tx.objectStore("dailyCuriosities").clear(),
      tx.objectStore("topicSubmissions").clear(),
      tx.objectStore("knowledgeGraphs").clear(),
      tx.objectStore("learningPaths").clear(),
      tx.objectStore("bookmarks").clear(),
      tx.objectStore("readingProgress").clear(),
      tx.objectStore("shelves").clear(),
      tx.objectStore("storyGraphCache").clear(),
      tx.objectStore("bookProjects").clear(),
      tx.objectStore("dailyDriftState").clear(),
      tx.objectStore("githubConnections").clear(),
      tx.objectStore("publications").clear(),
    ]);

    await Promise.all([
      ...data.stories.map((story) => tx.objectStore("stories").put(story)),
      ...data.history.map((entry) => tx.objectStore("history").put(entry)),
      ...data.tokenUsage.map((entry) => tx.objectStore("tokenUsage").put(entry)),
      ...data.journal.map((entry) => tx.objectStore("journal").put(entry)),
      ...data.dailyCuriosities.map((entry) =>
        tx.objectStore("dailyCuriosities").put(entry)
      ),
      ...data.topicSubmissions.map((entry) =>
        tx.objectStore("topicSubmissions").put(entry)
      ),
      ...data.knowledgeGraphs.map((entry) =>
        tx.objectStore("knowledgeGraphs").put(entry)
      ),
      ...data.learningPaths.map((entry) =>
        tx.objectStore("learningPaths").put(entry)
      ),
      ...data.bookmarks.map((entry) => tx.objectStore("bookmarks").put(entry)),
      ...data.readingProgress.map((entry) =>
        tx.objectStore("readingProgress").put(entry)
      ),
      ...data.shelves.map((entry) => tx.objectStore("shelves").put(entry)),
      ...data.storyGraphCache.map((entry) =>
        tx.objectStore("storyGraphCache").put(entry)
      ),
      ...data.bookProjects.map((entry) =>
        tx.objectStore("bookProjects").put(entry)
      ),
      ...data.dailyDriftState.map((entry) =>
        tx.objectStore("dailyDriftState").put(entry)
      ),
      ...data.githubConnections.map((entry) =>
        tx.objectStore("githubConnections").put(entry)
      ),
      ...data.publications.map((entry) =>
        tx.objectStore("publications").put(entry)
      ),
    ]);

    await tx.done;
    return;
  }

  if (mode === "localstorage") {
    setLocalData(data);
    return;
  }

  memoryData = data;
}

export async function getStorageMode(): Promise<StorageMode> {
  if (resolvedStorageMode) {
    return resolvedStorageMode;
  }

  try {
    await getDB();
    resolvedStorageMode = "indexeddb";
    return resolvedStorageMode;
  } catch {
    resolvedStorageMode = canUseLocalStorage() ? "localstorage" : "memory";
    return resolvedStorageMode;
  }
}

async function readAllData(): Promise<PersistedAppData> {
  const mode = await getStorageMode();
  return readAllFromMode(mode);
}

async function writeAllData(data: PersistedAppData): Promise<void> {
  const mode = await getStorageMode();
  await writeAllToMode(mode, data);
}

export type HistoryEntry = ReadingHistoryEntry;
export type TokenUsageEntry = TokenUsageRecord;
export type JournalEntry = CuriosityJournalEntry;

export async function saveStory(story: Story): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("stories", story);
    return;
  }

  const data = await readAllData();
  const stories = data.stories.filter((entry) => entry.id !== story.id);
  stories.push(story);
  await writeAllData({
    ...data,
    stories,
  });
}

export async function getStory(id: string): Promise<Story | undefined> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    return (await db.get("stories", id)) as Story | undefined;
  }

  const data = await readAllData();
  return data.stories.find((story) => story.id === id);
}

export async function getAllStories(): Promise<Story[]> {
  const data = await readAllData();
  return [...data.stories].sort((left, right) =>
    left.createdAt.localeCompare(right.createdAt)
  );
}

export async function getFavoriteStories(): Promise<Story[]> {
  const stories = await getAllStories();
  return stories.filter((story) => story.isFavorited);
}

export async function replaceStories(stories: Story[]): Promise<void> {
  const data = await readAllData();
  await writeAllData({
    ...data,
    stories,
  });
}

export async function getStoryShelves(): Promise<StoryShelf[]> {
  const data = await readAllData();
  return [...data.shelves].sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt)
  );
}

export async function saveStoryShelf(entry: StoryShelf): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("shelves", entry);
    return;
  }

  const data = await readAllData();
  await writeAllData({
    ...data,
    shelves: [
      ...data.shelves.filter((item) => item.id !== entry.id),
      entry,
    ],
  });
}

export async function deleteStoryShelf(id: string): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.delete("shelves", id);
    return;
  }

  const data = await readAllData();
  await writeAllData({
    ...data,
    shelves: data.shelves.filter((item) => item.id !== id),
  });
}

export async function deleteStory(id: string): Promise<void> {
  const data = await readAllData();
  await writeAllData({
    ...data,
    stories: data.stories.filter((story) => story.id !== id),
    history: data.history.filter((entry) => entry.storyId !== id),
    journal: data.journal.filter((entry) => entry.storyId !== id),
    bookmarks: data.bookmarks.filter((entry) => entry.storyId !== id),
    readingProgress: data.readingProgress.filter(
      (entry) => entry.storyId !== id
    ),
    shelves: data.shelves.map((shelf) => ({
      ...shelf,
      storyIds: shelf.storyIds.filter((storyId) => storyId !== id),
    })),
  });
}

export async function saveHistory(entry: HistoryEntry): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("history", entry);
    return;
  }

  const data = await readAllData();
  const history = data.history.filter((item) => item.storyId !== entry.storyId);
  history.push(entry);
  await writeAllData({
    ...data,
    history,
  });
}

export async function getHistory(): Promise<HistoryEntry[]> {
  const data = await readAllData();
  return [...data.history].sort((left, right) =>
    right.visitedAt.localeCompare(left.visitedAt)
  );
}

export async function replaceHistory(history: HistoryEntry[]): Promise<void> {
  const data = await readAllData();
  await writeAllData({
    ...data,
    history,
  });
}

export async function clearHistory(): Promise<void> {
  const data = await readAllData();
  await writeAllData({
    ...data,
    history: [],
  });
}

export async function saveTokenUsage(
  entry: Omit<TokenUsageEntry, "id"> | TokenUsageEntry
): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.add("tokenUsage", entry);
    return;
  }

  const data = await readAllData();
  const existingId = "id" in entry ? entry.id : undefined;
  const id =
    typeof existingId === "number"
      ? existingId
      : data.tokenUsage.reduce(
          (maxId, item) => Math.max(maxId, item.id ?? 0),
          0
        ) + 1;

  data.tokenUsage.push({
    ...entry,
    id,
  });

  await writeAllData(data);
}

export async function getTokenUsageByPeriod(
  period: "day" | "week" | "month"
): Promise<TokenUsageEntry[]> {
  const all = await getAllTokenUsage();
  const now = new Date();
  let cutoff: Date;

  switch (period) {
    case "day":
      cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case "week":
      cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "month":
      cutoff = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
  }

  return all.filter((entry) => new Date(entry.createdAt) >= cutoff);
}

export async function getAllTokenUsage(): Promise<TokenUsageEntry[]> {
  const data = await readAllData();
  return [...data.tokenUsage].sort((left, right) =>
    left.createdAt.localeCompare(right.createdAt)
  );
}

export async function replaceTokenUsage(
  tokenUsage: TokenUsageEntry[]
): Promise<void> {
  const data = await readAllData();
  await writeAllData({
    ...data,
    tokenUsage,
  });
}

export async function clearTokenUsage(): Promise<void> {
  const data = await readAllData();
  await writeAllData({
    ...data,
    tokenUsage: [],
  });
}

export async function exportAppData(): Promise<PersistedAppData> {
  return readAllData();
}

export async function importAppData(
  snapshot: Partial<PersistedAppData>,
  mode: "merge" | "overwrite"
): Promise<void> {
  const current = await readAllData();
  const incoming: PersistedAppData = {
    stories: snapshot.stories ?? [],
    history: snapshot.history ?? [],
    tokenUsage: snapshot.tokenUsage ?? [],
    journal: snapshot.journal ?? [],
    dailyCuriosities: snapshot.dailyCuriosities ?? [],
    topicSubmissions: snapshot.topicSubmissions ?? [],
    knowledgeGraphs: snapshot.knowledgeGraphs ?? [],
    learningPaths: snapshot.learningPaths ?? [],
    bookmarks: snapshot.bookmarks ?? [],
    readingProgress: snapshot.readingProgress ?? [],
    shelves: snapshot.shelves ?? [],
    bookProjects: snapshot.bookProjects ?? [],
    storyGraphCache: snapshot.storyGraphCache ?? [],
    dailyDriftState: snapshot.dailyDriftState ?? [],
    githubConnections: snapshot.githubConnections ?? [],
    publications: snapshot.publications ?? [],
  };

  const next =
    mode === "overwrite"
      ? incoming
      : {
          stories: [
            ...current.stories.filter(
              (story) =>
                !incoming.stories.some((incomingStory) => incomingStory.id === story.id)
            ),
            ...incoming.stories,
          ],
          history: [
            ...current.history.filter(
              (entry) =>
                !incoming.history.some(
                  (incomingEntry) => incomingEntry.storyId === entry.storyId
                )
            ),
            ...incoming.history,
          ],
          tokenUsage: [...current.tokenUsage, ...incoming.tokenUsage],
          journal: [
            ...current.journal.filter(
              (entry) =>
                !incoming.journal.some(
                  (incomingEntry) => incomingEntry.storyId === entry.storyId
                )
            ),
            ...incoming.journal,
          ],
          dailyCuriosities: [
            ...current.dailyCuriosities.filter(
              (entry) =>
                !incoming.dailyCuriosities.some(
                  (incomingEntry) => incomingEntry.id === entry.id
                )
            ),
            ...incoming.dailyCuriosities,
          ],
          topicSubmissions: [
            ...current.topicSubmissions.filter(
              (entry) =>
                !incoming.topicSubmissions.some(
                  (incomingEntry) => incomingEntry.id === entry.id
                )
            ),
            ...incoming.topicSubmissions,
          ],
          knowledgeGraphs: [
            ...current.knowledgeGraphs.filter(
              (entry) =>
                !incoming.knowledgeGraphs.some(
                  (incomingEntry) => incomingEntry.id === entry.id
                )
            ),
            ...incoming.knowledgeGraphs,
          ],
          learningPaths: [
            ...current.learningPaths.filter(
              (entry) =>
                !incoming.learningPaths.some(
                  (incomingEntry) => incomingEntry.id === entry.id
                )
            ),
            ...incoming.learningPaths,
          ],
          bookmarks: [
            ...current.bookmarks.filter(
              (entry) =>
                !incoming.bookmarks.some(
                  (incomingEntry) => incomingEntry.id === entry.id
                )
            ),
            ...incoming.bookmarks,
          ],
          readingProgress: [
            ...current.readingProgress.filter(
              (entry) =>
                !incoming.readingProgress.some(
                  (incomingEntry) =>
                    incomingEntry.storyId === entry.storyId &&
                    incomingEntry.layerLevel === entry.layerLevel
                )
            ),
            ...incoming.readingProgress,
          ],
          shelves: [
            ...current.shelves.filter(
              (entry) =>
                !incoming.shelves.some(
                  (incomingEntry) => incomingEntry.id === entry.id
                )
            ),
            ...incoming.shelves,
          ],
          bookProjects: [
            ...current.bookProjects.filter(
              (entry) =>
                !incoming.bookProjects.some(
                  (incomingEntry) => incomingEntry.id === entry.id
                )
            ),
            ...incoming.bookProjects,
          ],
          storyGraphCache: [
            ...current.storyGraphCache.filter(
              (entry) =>
                !incoming.storyGraphCache.some(
                  (incomingEntry) => incomingEntry.id === entry.id
                )
            ),
            ...incoming.storyGraphCache,
          ],
          dailyDriftState: [
            ...current.dailyDriftState.filter(
              (entry) =>
                !incoming.dailyDriftState.some(
                  (incomingEntry) => incomingEntry.id === entry.id
                )
            ),
            ...incoming.dailyDriftState,
          ],
          githubConnections: [
            ...current.githubConnections.filter(
              (entry) =>
                !incoming.githubConnections.some(
                  (incomingEntry) => incomingEntry.provider === entry.provider
                )
            ),
            ...incoming.githubConnections,
          ],
          publications: [
            ...current.publications.filter(
              (entry) =>
                !incoming.publications.some(
                  (incomingEntry) => incomingEntry.id === entry.id
                )
            ),
            ...incoming.publications,
          ],
        };

  await writeAllData(next);
}

export async function saveCuriosityJournalEntry(
  entry: CuriosityJournalEntry
): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("journal", entry);
    return;
  }

  const data = await readAllData();
  const journal = data.journal.filter((item) => item.storyId !== entry.storyId);
  journal.push(entry);
  await writeAllData({
    ...data,
    journal,
  });
}

export async function getCuriosityJournal(): Promise<CuriosityJournalEntry[]> {
  const data = await readAllData();
  return [...data.journal].sort((left, right) =>
    right.lastReadAt.localeCompare(left.lastReadAt)
  );
}

export async function saveDailyCuriosity(
  entry: DailyCuriosity
): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("dailyCuriosities", entry);
    return;
  }

  const data = await readAllData();
  const dailyCuriosities = data.dailyCuriosities.filter(
    (item) => item.id !== entry.id
  );
  dailyCuriosities.push(entry);
  await writeAllData({
    ...data,
    dailyCuriosities,
  });
}

export async function getDailyCuriosities(): Promise<DailyCuriosity[]> {
  const data = await readAllData();
  return [...data.dailyCuriosities].sort((left, right) =>
    right.date.localeCompare(left.date)
  );
}

export async function saveDailyDriftState(
  entry: DailyDriftState
): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("dailyDriftState", entry);
    return;
  }

  const data = await readAllData();
  await writeAllData({
    ...data,
    dailyDriftState: [
      ...data.dailyDriftState.filter((item) => item.id !== entry.id),
      entry,
    ],
  });
}

export async function getDailyDriftState(): Promise<DailyDriftState[]> {
  const data = await readAllData();
  return [...data.dailyDriftState].sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt)
  );
}

export async function saveTopicSubmission(
  entry: TopicSubmission
): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("topicSubmissions", entry);
    return;
  }

  const data = await readAllData();
  const topicSubmissions = data.topicSubmissions.filter(
    (item) => item.id !== entry.id
  );
  topicSubmissions.push(entry);
  await writeAllData({
    ...data,
    topicSubmissions,
  });
}

export async function getTopicSubmissions(): Promise<TopicSubmission[]> {
  const data = await readAllData();
  return [...data.topicSubmissions].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt)
  );
}

export async function saveKnowledgeGraph(
  entry: KnowledgeGraphSnapshot
): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("knowledgeGraphs", entry);
    return;
  }

  const data = await readAllData();
  const knowledgeGraphs = data.knowledgeGraphs.filter(
    (item) => item.id !== entry.id
  );
  knowledgeGraphs.push(entry);
  await writeAllData({
    ...data,
    knowledgeGraphs,
  });
}

export async function getKnowledgeGraphs(): Promise<KnowledgeGraphSnapshot[]> {
  const data = await readAllData();
  return [...data.knowledgeGraphs].sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt)
  );
}

export async function saveLearningPath(entry: LearningPath): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("learningPaths", entry);
    return;
  }

  const data = await readAllData();
  const learningPaths = data.learningPaths.filter((item) => item.id !== entry.id);
  learningPaths.push(entry);
  await writeAllData({
    ...data,
    learningPaths,
  });
}

export async function getLearningPaths(): Promise<LearningPath[]> {
  const data = await readAllData();
  return [...data.learningPaths].sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt)
  );
}

export async function saveBookmark(entry: StoryBookmark): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("bookmarks", entry);
    return;
  }

  const data = await readAllData();
  await writeAllData({
    ...data,
    bookmarks: [
      ...data.bookmarks.filter((item) => item.id !== entry.id),
      entry,
    ],
  });
}

export async function deleteBookmark(id: string): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.delete("bookmarks", id);
    return;
  }

  const data = await readAllData();
  await writeAllData({
    ...data,
    bookmarks: data.bookmarks.filter((item) => item.id !== id),
  });
}

export async function getBookmarks(storyId?: string): Promise<StoryBookmark[]> {
  const data = await readAllData();
  return data.bookmarks
    .filter((bookmark) => !storyId || bookmark.storyId === storyId)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export async function saveReadingProgress(
  entry: StoryReadingProgress
): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("readingProgress", entry);
    return;
  }

  const data = await readAllData();
  await writeAllData({
    ...data,
    readingProgress: [
      ...data.readingProgress.filter(
        (item) =>
          item.storyId !== entry.storyId || item.layerLevel !== entry.layerLevel
      ),
      entry,
    ],
  });
}

export async function getReadingProgress(
  storyId: string
): Promise<StoryReadingProgress[]> {
  const data = await readAllData();
  return data.readingProgress
    .filter((entry) => entry.storyId === storyId)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export async function getBookProjects(): Promise<BookProject[]> {
  const data = await readAllData();
  return [...data.bookProjects].sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt)
  );
}

export async function getBookProject(
  id: string
): Promise<BookProject | undefined> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    return (await db.get("bookProjects", id)) as BookProject | undefined;
  }

  const data = await readAllData();
  return data.bookProjects.find((project) => project.id === id);
}

export async function saveBookProject(project: BookProject): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    const existing = (await db.get("bookProjects", project.id)) as
      | BookProject
      | undefined;
    if (existing && existing.updatedAt > project.updatedAt) {
      return;
    }
    await db.put("bookProjects", project);
    return;
  }

  const data = await readAllData();
  const existing = data.bookProjects.find((entry) => entry.id === project.id);
  if (existing && existing.updatedAt > project.updatedAt) {
    return;
  }

  await writeAllData({
    ...data,
    bookProjects: [
      ...data.bookProjects.filter((entry) => entry.id !== project.id),
      project,
    ],
  });
}

export async function deleteBookProject(id: string): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.delete("bookProjects", id);
    return;
  }

  const data = await readAllData();
  await writeAllData({
    ...data,
    bookProjects: data.bookProjects.filter((entry) => entry.id !== id),
  });
}

export async function getGitHubConnection(): Promise<
  GitHubConnection | undefined
> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    return (await db.get("githubConnections", "github")) as
      | GitHubConnection
      | undefined;
  }

  const data = await readAllData();
  return data.githubConnections.find((entry) => entry.provider === "github");
}

export async function saveGitHubConnection(
  connection: GitHubConnection
): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("githubConnections", connection);
    return;
  }

  const data = await readAllData();
  await writeAllData({
    ...data,
    githubConnections: [
      ...data.githubConnections.filter(
        (entry) => entry.provider !== connection.provider
      ),
      connection,
    ],
  });
}

export async function clearGitHubConnection(): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.delete("githubConnections", "github");
    return;
  }

  const data = await readAllData();
  await writeAllData({
    ...data,
    githubConnections: data.githubConnections.filter(
      (entry) => entry.provider !== "github"
    ),
  });
}

export async function getPublications(): Promise<GitHubPublicationRecord[]> {
  const data = await readAllData();
  return [...data.publications].sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt)
  );
}

export async function savePublicationRecord(
  record: GitHubPublicationRecord
): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.put("publications", record);
    return;
  }

  const data = await readAllData();
  await writeAllData({
    ...data,
    publications: [
      ...data.publications.filter((entry) => entry.id !== record.id),
      record,
    ],
  });
}

export async function deletePublicationRecord(id: string): Promise<void> {
  const mode = await getStorageMode();
  if (mode === "indexeddb") {
    const db = await getDB();
    await db.delete("publications", id);
    return;
  }

  const data = await readAllData();
  await writeAllData({
    ...data,
    publications: data.publications.filter((entry) => entry.id !== id),
  });
}

export async function getPublicationByStoryId(
  storyId: string
): Promise<GitHubPublicationRecord | undefined> {
  const publications = await getPublications();
  return publications.find((record) => record.localStoryId === storyId);
}

export async function getPublicationByShareId(
  shareId: string
): Promise<GitHubPublicationRecord | undefined> {
  const publications = await getPublications();
  return publications.find((record) => record.shareId === shareId);
}
