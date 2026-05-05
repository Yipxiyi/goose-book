import { openDB, type IDBPDatabase } from "idb";
import type { Story, TokenUsage } from "@/types";

const DB_NAME = "goose-book";
const DB_VERSION = 1;

let dbInstance: IDBPDatabase | null = null;

async function getDB(): Promise<IDBPDatabase> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Stories store
      if (!db.objectStoreNames.contains("stories")) {
        const storyStore = db.createObjectStore("stories", { keyPath: "id" });
        storyStore.createIndex("by-createdAt", "createdAt");
        storyStore.createIndex("by-language", "language");
        storyStore.createIndex("by-favorited", "isFavorited");
      }

      // Reading history store
      if (!db.objectStoreNames.contains("history")) {
        const historyStore = db.createObjectStore("history", {
          keyPath: "storyId",
        });
        historyStore.createIndex("by-visitedAt", "visitedAt");
      }

      // Token usage store
      if (!db.objectStoreNames.contains("tokenUsage")) {
        const tokenStore = db.createObjectStore("tokenUsage", {
          keyPath: "id",
          autoIncrement: true,
        });
        tokenStore.createIndex("by-timestamp", "timestamp");
        tokenStore.createIndex("by-storyId", "storyId");
      }

      // Curiosity paths store
      if (!db.objectStoreNames.contains("curiosityPaths")) {
        db.createObjectStore("curiosityPaths", { keyPath: "id" });
      }
    },
  });

  return dbInstance;
}

// Stories
export async function saveStory(story: Story): Promise<void> {
  const db = await getDB();
  await db.put("stories", story);
}

export async function getStory(id: string): Promise<Story | undefined> {
  const db = await getDB();
  return db.get("stories", id);
}

export async function getAllStories(): Promise<Story[]> {
  const db = await getDB();
  return db.getAllFromIndex("stories", "by-createdAt");
}

export async function getFavoriteStories(): Promise<Story[]> {
  const db = await getDB();
  const all = await db.getAll("stories");
  return all.filter((s) => s.isFavorited);
}

export async function deleteStory(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("stories", id);
}

// Reading history
export interface HistoryEntry {
  storyId: string;
  topic: string;
  title: string;
  language: "zh" | "en";
  currentLayer: number;
  readProgress: number;
  visitedAt: string;
  estimatedReadTime: number;
  narrativeStyle: "story" | "detective" | "timeTravel" | "conversation" | "experiment" | "poetic" | "dictionary" | "casual";
}

export async function saveHistory(entry: HistoryEntry): Promise<void> {
  const db = await getDB();
  await db.put("history", entry);
}

export async function getHistory(): Promise<HistoryEntry[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex("history", "by-visitedAt");
  return all.reverse(); // most recent first
}

export async function clearHistory(): Promise<void> {
  const db = await getDB();
  await db.clear("history");
}

// Token usage
export interface TokenUsageEntry {
  id?: number;
  storyId: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  model: string;
  estimatedCost: number;
  timestamp: string;
}

export async function saveTokenUsage(
  entry: Omit<TokenUsageEntry, "id">
): Promise<void> {
  const db = await getDB();
  await db.add("tokenUsage", entry);
}

export async function getTokenUsageByPeriod(
  period: "day" | "week" | "month"
): Promise<TokenUsageEntry[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex("tokenUsage", "by-timestamp");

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

  return all.filter((e) => new Date(e.timestamp) >= cutoff);
}

export async function getAllTokenUsage(): Promise<TokenUsageEntry[]> {
  const db = await getDB();
  return db.getAllFromIndex("tokenUsage", "by-timestamp");
}
