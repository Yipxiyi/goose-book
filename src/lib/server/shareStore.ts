import { promises as fs } from "node:fs";
import path from "node:path";
import { v4 as uuid } from "uuid";
import type { Story } from "@/types";

export interface SharedStoryRecord {
  id: string;
  storyId: string;
  title: string;
  eggSummary: string;
  sharedLayer: number;
  content: string;
  narrativeStyle: string;
  sourceUrl?: string;
  sourceTitle?: string;
  sourceSite?: string;
  generatedAt: string;
  createdAt: string;
  revokedAt?: string;
}

const STORE_DIR = path.join(process.cwd(), ".goose-book-data");
const STORE_FILE = path.join(STORE_DIR, "shared-stories.json");

async function ensureStore() {
  await fs.mkdir(STORE_DIR, { recursive: true });
  try {
    await fs.access(STORE_FILE);
  } catch {
    await fs.writeFile(STORE_FILE, "[]", "utf8");
  }
}

async function readSharedStories(): Promise<SharedStoryRecord[]> {
  await ensureStore();
  const raw = await fs.readFile(STORE_FILE, "utf8");
  return JSON.parse(raw) as SharedStoryRecord[];
}

async function writeSharedStories(records: SharedStoryRecord[]) {
  await ensureStore();
  await fs.writeFile(STORE_FILE, JSON.stringify(records, null, 2), "utf8");
}

export async function createSharedStoryRecord(
  story: Story,
  sharedLayer: number
): Promise<SharedStoryRecord> {
  const records = await readSharedStories();
  const targetLayer =
    story.layers.find((layer) => layer.level === sharedLayer) ?? story.layers[0];
  const eggLayer = story.layers.find((layer) => layer.level === 1) ?? story.layers[0];

  const record: SharedStoryRecord = {
    id: uuid(),
    storyId: story.id,
    title: story.title,
    eggSummary: eggLayer.content,
    sharedLayer: targetLayer.level,
    content: targetLayer.content,
    narrativeStyle: story.narrativeStyleName ?? story.narrativeStyle,
    sourceUrl: story.sourceUrl,
    sourceTitle: story.sourceTitle,
    sourceSite: story.sourceSite,
    generatedAt: story.createdAt,
    createdAt: new Date().toISOString(),
  };

  records.push(record);
  await writeSharedStories(records);
  return record;
}

export async function getSharedStoryRecord(id: string) {
  const records = await readSharedStories();
  return records.find((record) => record.id === id) ?? null;
}

export async function revokeSharedStoryRecord(id: string) {
  const records = await readSharedStories();
  const updated = records.map((record) =>
    record.id === id
      ? {
          ...record,
          revokedAt: new Date().toISOString(),
        }
      : record
  );
  await writeSharedStories(updated);
  return updated.find((record) => record.id === id) ?? null;
}
