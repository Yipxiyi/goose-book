import { promises as fs } from "node:fs";
import path from "node:path";
import type { GooseHubAnalyticsEvent, GooseHubEntryStats } from "@/types";

interface KVListResult {
  keys: Array<{ name: string }>;
  list_complete?: boolean;
  cursor?: string;
}

interface AnalyticsKVNamespace {
  delete(key: string): Promise<void>;
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl?: number }
  ): Promise<void>;
  list(options?: { prefix?: string; cursor?: string }): Promise<KVListResult>;
}

interface AnalyticsCloudflareEnv {
  GOOSE_BOOK_SHARES?: AnalyticsKVNamespace;
}

const STORE_DIR = path.join(process.cwd(), ".goose-book-data");
const ANALYTICS_FILE = path.join(STORE_DIR, "goosehub-analytics.json");
const EVENT_SESSION_FILE = path.join(STORE_DIR, "goosehub-event-sessions.json");
const ANALYTICS_PREFIX = "analytics:";
const EVENT_SESSION_PREFIX = "event-session:";
const EVENT_SESSION_TTL_SECONDS = 60 * 60 * 2;

interface GooseHubEventSession {
  createdAt: string;
  shareId: string;
  usedEvents: GooseHubAnalyticsEvent[];
}

async function getAnalyticsKV(): Promise<AnalyticsKVNamespace | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const context = await getCloudflareContext({ async: true });
    return (context.env as AnalyticsCloudflareEnv).GOOSE_BOOK_SHARES ?? null;
  } catch {
    return null;
  }
}

async function ensureStore() {
  await fs.mkdir(STORE_DIR, { recursive: true });
  try {
    await fs.access(ANALYTICS_FILE);
  } catch {
    await fs.writeFile(ANALYTICS_FILE, "[]", "utf8");
  }
  try {
    await fs.access(EVENT_SESSION_FILE);
  } catch {
    await fs.writeFile(EVENT_SESSION_FILE, "[]", "utf8");
  }
}

async function hashEventToken(token: string): Promise<string> {
  const bytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function createEmptyStats(shareId: string): GooseHubEntryStats {
  return {
    shareId,
    reads: 0,
    completions: 0,
    saves: 0,
    shares: 0,
    updatedAt: new Date().toISOString(),
  };
}

function applyEvent(
  stats: GooseHubEntryStats,
  event: GooseHubAnalyticsEvent
): GooseHubEntryStats {
  return {
    ...stats,
    reads: stats.reads + (event === "read" ? 1 : 0),
    completions: stats.completions + (event === "complete" ? 1 : 0),
    saves: stats.saves + (event === "save" ? 1 : 0),
    shares: stats.shares + (event === "share" ? 1 : 0),
    updatedAt: new Date().toISOString(),
  };
}

async function readLocalStats(): Promise<GooseHubEntryStats[]> {
  await ensureStore();
  const raw = await fs.readFile(ANALYTICS_FILE, "utf8");
  return JSON.parse(raw) as GooseHubEntryStats[];
}

async function writeLocalStats(stats: GooseHubEntryStats[]) {
  await ensureStore();
  await fs.writeFile(ANALYTICS_FILE, JSON.stringify(stats, null, 2), "utf8");
}

async function readLocalSessions(): Promise<
  Array<GooseHubEventSession & { tokenHash: string }>
> {
  await ensureStore();
  const raw = await fs.readFile(EVENT_SESSION_FILE, "utf8");
  return JSON.parse(raw) as Array<GooseHubEventSession & { tokenHash: string }>;
}

async function writeLocalSessions(
  sessions: Array<GooseHubEventSession & { tokenHash: string }>
) {
  await ensureStore();
  await fs.writeFile(EVENT_SESSION_FILE, JSON.stringify(sessions, null, 2), "utf8");
}

export async function listGooseHubStats(): Promise<
  Record<string, GooseHubEntryStats>
> {
  const kv = await getAnalyticsKV();
  if (!kv) {
    const stats = await readLocalStats();
    return Object.fromEntries(stats.map((item) => [item.shareId, item]));
  }

  const keys: string[] = [];
  let cursor: string | undefined;

  do {
    const page = await kv.list({ prefix: ANALYTICS_PREFIX, cursor });
    keys.push(...page.keys.map((key) => key.name));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  const stats = await Promise.all(
    keys.map(async (key) => {
      const raw = await kv.get(key);
      return raw ? (JSON.parse(raw) as GooseHubEntryStats) : null;
    })
  );

  return Object.fromEntries(
    (stats.filter(Boolean) as GooseHubEntryStats[]).map((item) => [
      item.shareId,
      item,
    ])
  );
}

export async function recordGooseHubEvent(
  shareId: string,
  event: GooseHubAnalyticsEvent
): Promise<GooseHubEntryStats> {
  const kv = await getAnalyticsKV();
  const key = `${ANALYTICS_PREFIX}${shareId}`;

  if (kv) {
    const raw = await kv.get(key);
    const current = raw
      ? (JSON.parse(raw) as GooseHubEntryStats)
      : createEmptyStats(shareId);
    const next = applyEvent(current, event);
    await kv.put(key, JSON.stringify(next));
    return next;
  }

  const stats = await readLocalStats();
  const current =
    stats.find((item) => item.shareId === shareId) ?? createEmptyStats(shareId);
  const next = applyEvent(current, event);

  await writeLocalStats([
    ...stats.filter((item) => item.shareId !== shareId),
    next,
  ]);
  return next;
}

export async function createGooseHubEventSession(shareId: string) {
  const token = crypto.randomUUID();
  const tokenHash = await hashEventToken(token);
  const session: GooseHubEventSession = {
    createdAt: new Date().toISOString(),
    shareId,
    usedEvents: [],
  };
  const kv = await getAnalyticsKV();

  if (kv) {
    await kv.put(
      `${EVENT_SESSION_PREFIX}${tokenHash}`,
      JSON.stringify(session),
      { expirationTtl: EVENT_SESSION_TTL_SECONDS }
    );
    return token;
  }

  const sessions = await readLocalSessions();
  await writeLocalSessions([
    ...sessions.filter((item) => item.tokenHash !== tokenHash),
    { ...session, tokenHash },
  ]);
  return token;
}

export async function verifyGooseHubEventSession(
  shareId: string,
  event: GooseHubAnalyticsEvent,
  token?: string
) {
  if (!token) {
    return false;
  }

  const tokenHash = await hashEventToken(token);
  const key = `${EVENT_SESSION_PREFIX}${tokenHash}`;
  const kv = await getAnalyticsKV();

  if (kv) {
    const raw = await kv.get(key);
    if (!raw) {
      return false;
    }

    const session = JSON.parse(raw) as GooseHubEventSession;
    if (session.shareId !== shareId || session.usedEvents.includes(event)) {
      return false;
    }

    await kv.put(
      key,
      JSON.stringify({
        ...session,
        usedEvents: [...session.usedEvents, event],
      }),
      { expirationTtl: EVENT_SESSION_TTL_SECONDS }
    );
    return true;
  }

  const sessions = await readLocalSessions();
  const session = sessions.find((item) => item.tokenHash === tokenHash);
  if (
    !session ||
    session.shareId !== shareId ||
    session.usedEvents.includes(event)
  ) {
    return false;
  }

  await writeLocalSessions([
    ...sessions.filter((item) => item.tokenHash !== tokenHash),
    {
      ...session,
      usedEvents: [...session.usedEvents, event],
    },
  ]);
  return true;
}
