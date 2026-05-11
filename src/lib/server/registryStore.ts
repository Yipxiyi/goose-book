import { promises as fs } from "node:fs";
import path from "node:path";
import { buildRegistryEntryFromShare } from "@/lib/services/goosehubRegistry";
import type { GooseHubRegistryEntry, PublicShareRecord } from "@/types";

interface KVListResult {
  keys: Array<{ name: string }>;
  list_complete?: boolean;
  cursor?: string;
}

interface RegistryKVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string; cursor?: string }): Promise<KVListResult>;
}

interface RegistryCloudflareEnv {
  GOOSE_BOOK_SHARES?: RegistryKVNamespace;
}

const STORE_DIR = path.join(process.cwd(), ".goose-book-data");
const REGISTRY_FILE = path.join(STORE_DIR, "goosehub-registry.json");
const SHARE_FILE = path.join(STORE_DIR, "shared-stories.json");
const REGISTRY_PREFIX = "registry:";
const SHARE_PREFIX = "share:";

async function getRegistryKV(): Promise<RegistryKVNamespace | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const context = await getCloudflareContext({ async: true });
    return (context.env as RegistryCloudflareEnv).GOOSE_BOOK_SHARES ?? null;
  } catch {
    return null;
  }
}

async function ensureStore() {
  await fs.mkdir(STORE_DIR, { recursive: true });
  try {
    await fs.access(REGISTRY_FILE);
  } catch {
    await fs.writeFile(REGISTRY_FILE, "[]", "utf8");
  }
}

async function readLocalEntries(): Promise<GooseHubRegistryEntry[]> {
  await ensureStore();
  const raw = await fs.readFile(REGISTRY_FILE, "utf8");
  return JSON.parse(raw) as GooseHubRegistryEntry[];
}

async function readLocalShareRecords(): Promise<PublicShareRecord[]> {
  try {
    const raw = await fs.readFile(SHARE_FILE, "utf8");
    return JSON.parse(raw) as PublicShareRecord[];
  } catch {
    return [];
  }
}

async function writeLocalEntries(entries: GooseHubRegistryEntry[]) {
  await ensureStore();
  await fs.writeFile(REGISTRY_FILE, JSON.stringify(entries, null, 2), "utf8");
}

async function listKVValues<T>(
  kv: RegistryKVNamespace,
  prefix: string
): Promise<T[]> {
  const keys: string[] = [];
  let cursor: string | undefined;

  do {
    const page = await kv.list({ prefix, cursor });
    keys.push(...page.keys.map((key) => key.name));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  const records = await Promise.all(
    keys.map(async (key) => {
      const raw = await kv.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    })
  );

  return records.filter(Boolean) as T[];
}

function mergeRegistryEntries(
  entries: GooseHubRegistryEntry[],
  shares: PublicShareRecord[]
): GooseHubRegistryEntry[] {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));

  shares.forEach((share) => {
    const entry = buildRegistryEntryFromShare(share);
    if (!entry) {
      byId.delete(share.id);
      return;
    }

    byId.set(entry.id, entry);
  });

  return Array.from(byId.values());
}

export async function listRegistryEntries(): Promise<GooseHubRegistryEntry[]> {
  const kv = await getRegistryKV();
  if (!kv) {
    return mergeRegistryEntries(await readLocalEntries(), await readLocalShareRecords());
  }

  return mergeRegistryEntries(
    await listKVValues<GooseHubRegistryEntry>(kv, REGISTRY_PREFIX),
    await listKVValues<PublicShareRecord>(kv, SHARE_PREFIX)
  );
}

export async function getRegistryEntry(id: string) {
  const kv = await getRegistryKV();
  if (kv) {
    const raw = await kv.get(`${REGISTRY_PREFIX}${id}`);
    return raw ? (JSON.parse(raw) as GooseHubRegistryEntry) : null;
  }

  const entries = await readLocalEntries();
  return entries.find((entry) => entry.id === id) ?? null;
}

export async function syncRegistryEntryFromShare(record: PublicShareRecord) {
  const entry = buildRegistryEntryFromShare(record);
  const kv = await getRegistryKV();

  if (kv) {
    if (!entry) {
      await kv.delete(`${REGISTRY_PREFIX}${record.id}`);
      return null;
    }

    await kv.put(`${REGISTRY_PREFIX}${entry.id}`, JSON.stringify(entry));
    return entry;
  }

  const entries = await readLocalEntries();
  const withoutRecord = entries.filter((candidate) => candidate.id !== record.id);

  if (!entry) {
    await writeLocalEntries(withoutRecord);
    return null;
  }

  await writeLocalEntries([...withoutRecord, entry]);
  return entry;
}
