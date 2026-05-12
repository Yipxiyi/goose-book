import { NextResponse } from "next/server";

interface GuardKVNamespace {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl?: number }
  ): Promise<void>;
}

interface GuardCloudflareEnv {
  GOOSE_BOOK_SHARES?: GuardKVNamespace;
}

interface RateLimitOptions {
  limit: number;
  request: Request;
  scope: string;
  windowSeconds: number;
}

interface RateLimitState {
  count: number;
  resetAt: number;
}

const memoryRateLimit = new Map<string, RateLimitState>();

function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0];
  return (
    request.headers.get("cf-connecting-ip") ??
    forwardedFor?.trim() ??
    "unknown"
  );
}

async function getGuardKV(): Promise<GuardKVNamespace | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const context = await getCloudflareContext({ async: true });
    return (context.env as GuardCloudflareEnv).GOOSE_BOOK_SHARES ?? null;
  } catch {
    return null;
  }
}

export async function checkRateLimit({
  limit,
  request,
  scope,
  windowSeconds,
}: RateLimitOptions): Promise<NextResponse | null> {
  const ip = getClientIp(request);
  const now = Date.now();
  const windowId = Math.floor(now / (windowSeconds * 1000));
  const key = `rate-limit:${scope}:${ip}:${windowId}`;
  const resetAt = (windowId + 1) * windowSeconds * 1000;
  const kv = await getGuardKV();

  if (kv) {
    const current = Number((await kv.get(key)) ?? "0");
    if (current >= limit) {
      return rateLimitResponse(resetAt);
    }

    await kv.put(key, String(current + 1), {
      expirationTtl: windowSeconds * 2,
    });
    return null;
  }

  const current = memoryRateLimit.get(key) ?? { count: 0, resetAt };
  if (current.count >= limit) {
    return rateLimitResponse(current.resetAt);
  }

  memoryRateLimit.set(key, {
    count: current.count + 1,
    resetAt,
  });
  return null;
}

function rateLimitResponse(resetAt: number): NextResponse {
  const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
  return NextResponse.json(
    { error: "Too many requests. Please try again later." },
    {
      headers: {
        "Retry-After": String(retryAfter),
      },
      status: 429,
    }
  );
}

export async function readJsonBody<T>(
  request: Request,
  maxBytes: number
): Promise<T> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > maxBytes) {
    throw new Error("Request body is too large.");
  }

  const body = await readLimitedText(request, maxBytes);
  return JSON.parse(body) as T;
}

export async function readLimitedText(
  request: Request,
  maxBytes: number
): Promise<string> {
  if (!request.body) {
    return "";
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let receivedBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    receivedBytes += value.byteLength;
    if (receivedBytes > maxBytes) {
      throw new Error("Request body is too large.");
    }
    chunks.push(value);
  }

  const body = new Uint8Array(receivedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder().decode(body);
}
