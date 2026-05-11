import { promises as fs } from "node:fs";
import path from "node:path";
import { v4 as uuid } from "uuid";
import {
  assertPublishableShare,
  buildPublicShareRecord,
  isPubliclyReadableVisibility,
  type PublishStoryInput,
} from "@/lib/services/publishing";
import { syncRegistryEntryFromShare } from "@/lib/server/registryStore";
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

async function hashShareToken(token: string): Promise<string> {
  const bytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function createShareRevokeToken() {
  return `${crypto.randomUUID()}.${uuid()}`;
}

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
): Promise<{ record: PublicShareRecord; revokeToken: string }> {
  assertPublishableShare(input);

  const revokeToken = createShareRevokeToken();
  const record = {
    ...buildPublicShareRecord(uuid(), input),
    revokeTokenHash: await hashShareToken(revokeToken),
  };
  await putSharedStoryRecord(record);
  await syncRegistryEntryFromShare(record);
  return { record, revokeToken };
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

export async function verifyShareRevokeToken(
  record: PublicShareRecord,
  token?: string
) {
  if (!record.revokeTokenHash || !token) {
    return false;
  }

  return (await hashShareToken(token)) === record.revokeTokenHash;
}

export async function revokeSharedStoryRecord(id: string, token?: string) {
  const record = await getSharedStoryRecord(id);
  if (!record) {
    return null;
  }
  if (!(await verifyShareRevokeToken(record, token))) {
    throw new Error("Unauthorized share revoke.");
  }

  const revokedRecord = {
    ...record,
    revokedAt: new Date().toISOString(),
  };
  await putSharedStoryRecord(revokedRecord);
  await syncRegistryEntryFromShare(revokedRecord);
  return revokedRecord;
}
