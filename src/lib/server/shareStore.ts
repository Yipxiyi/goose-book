import { promises as fs } from "node:fs";
import path from "node:path";
import { v4 as uuid } from "uuid";
import {
  assertPublishableShare,
  buildPublicShareRecord,
  isPubliclyReadableVisibility,
  type PublishStoryInput,
} from "@/lib/services/publishing";
import type { PublicShareRecord } from "@/types";

interface ShareKVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

interface ShareCloudflareEnv {
  GOOSE_BOOK_SHARES?: ShareKVNamespace;
}

const STORE_DIR = path.join(process.cwd(), ".goose-book-data");
const STORE_FILE = path.join(STORE_DIR, "shared-stories.json");
const KV_PREFIX = "share:";

async function getShareKV(): Promise<ShareKVNamespace | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const context = await getCloudflareContext({ async: true });
    return (context.env as ShareCloudflareEnv).GOOSE_BOOK_SHARES ?? null;
  } catch {
    return null;
  }
}

async function ensureStore() {
  await fs.mkdir(STORE_DIR, { recursive: true });
  try {
    await fs.access(STORE_FILE);
  } catch {
    await fs.writeFile(STORE_FILE, "[]", "utf8");
  }
}

async function readSharedStories(): Promise<PublicShareRecord[]> {
  await ensureStore();
  const raw = await fs.readFile(STORE_FILE, "utf8");
  return JSON.parse(raw) as PublicShareRecord[];
}

async function writeSharedStories(records: PublicShareRecord[]) {
  await ensureStore();
  await fs.writeFile(STORE_FILE, JSON.stringify(records, null, 2), "utf8");
}

async function putSharedStoryRecord(record: PublicShareRecord) {
  const kv = await getShareKV();
  if (kv) {
    await kv.put(`${KV_PREFIX}${record.id}`, JSON.stringify(record));
    return;
  }

  const records = await readSharedStories();
  const nextRecords = [
    ...records.filter((candidate) => candidate.id !== record.id),
    record,
  ];
  await writeSharedStories(nextRecords);
}

export async function createSharedStoryRecord(
  input: PublishStoryInput
): Promise<PublicShareRecord> {
  assertPublishableShare(input);

  const record = buildPublicShareRecord(uuid(), input);
  await putSharedStoryRecord(record);
  return record;
}

export async function getSharedStoryRecord(id: string) {
  const kv = await getShareKV();
  if (kv) {
    const raw = await kv.get(`${KV_PREFIX}${id}`);
    return raw ? (JSON.parse(raw) as PublicShareRecord) : null;
  }

  const records = await readSharedStories();
  return records.find((record) => record.id === id) ?? null;
}

export function isReadableSharedStoryRecord(
  record: PublicShareRecord | null
): record is PublicShareRecord {
  return Boolean(
    record &&
      !record.revokedAt &&
      isPubliclyReadableVisibility(record.visibility)
  );
}

export async function revokeSharedStoryRecord(id: string) {
  const record = await getSharedStoryRecord(id);
  if (!record) {
    return null;
  }

  const revokedRecord = {
    ...record,
    revokedAt: new Date().toISOString(),
  };
  await putSharedStoryRecord(revokedRecord);
  return revokedRecord;
}
