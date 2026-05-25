import type { GitHubConnection, GitHubConnectionStatus } from "@/types";

const SESSION_COOKIE = "goose_book_github_session";
const STATE_COOKIE = "goose_book_github_state";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;

interface GitHubAuthEnv {
  clientId: string;
  clientSecret: string;
  appSlug?: string;
  sessionSecret: string;
}

interface GitHubTokenResponse {
  access_token?: string;
  token_type?: string;
  scope?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

export interface GitHubSession {
  accessToken: string;
  tokenType: string;
  scopes: string[];
  expiresAt?: string;
  connection: GitHubConnection;
}

interface GitHubUserResponse {
  id: number;
  login: string;
  avatar_url?: string;
  html_url: string;
}

function getGitHubAuthEnv(): GitHubAuthEnv | null {
  const clientId = process.env.GITHUB_APP_CLIENT_ID;
  const clientSecret = process.env.GITHUB_APP_CLIENT_SECRET;
  const sessionSecret = process.env.GITHUB_SESSION_SECRET;

  if (!clientId || !clientSecret || !sessionSecret) {
    return null;
  }

  return {
    clientId,
    clientSecret,
    appSlug: process.env.GITHUB_APP_SLUG,
    sessionSecret,
  };
}

export function isGitHubAuthConfigured(): boolean {
  return Boolean(getGitHubAuthEnv());
}

function encodeBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function decodeBase64Url(value: string): ArrayBuffer {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    "="
  );
  const buffer = Buffer.from(padded, "base64");
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer;
}

async function importSessionKey(secret: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(secret)
  );
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

async function sealSession(session: GitHubSession, secret: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await importSessionKey(secret);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(JSON.stringify(session))
  );

  return `${encodeBase64Url(iv)}.${encodeBase64Url(new Uint8Array(encrypted))}`;
}

async function unsealSession(
  value: string,
  secret: string
): Promise<GitHubSession | null> {
  const [ivValue, encryptedValue] = value.split(".");
  if (!ivValue || !encryptedValue) {
    return null;
  }

  try {
    const key = await importSessionKey(secret);
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: decodeBase64Url(ivValue) },
      key,
      decodeBase64Url(encryptedValue)
    );
    return JSON.parse(new TextDecoder().decode(decrypted)) as GitHubSession;
  } catch {
    return null;
  }
}

function parseCookies(request: Request): Map<string, string> {
  const header = request.headers.get("cookie") ?? "";
  const cookies = new Map<string, string>();
  for (const part of header.split(";")) {
    const [rawName, ...rawValue] = part.trim().split("=");
    if (!rawName) {
      continue;
    }
    cookies.set(rawName, decodeURIComponent(rawValue.join("=")));
  }
  return cookies;
}

function isExpired(session: GitHubSession): boolean {
  return Boolean(session.expiresAt && Date.now() >= Date.parse(session.expiresAt));
}

export async function readGitHubSession(
  request: Request
): Promise<GitHubSession | null> {
  const env = getGitHubAuthEnv();
  if (!env) {
    return null;
  }

  const cookie = parseCookies(request).get(SESSION_COOKIE);
  if (!cookie) {
    return null;
  }

  const session = await unsealSession(cookie, env.sessionSecret);
  if (!session || isExpired(session)) {
    return null;
  }

  return session;
}

export function buildGitHubConnectUrl(request: Request, state: string): string {
  const env = getGitHubAuthEnv();
  if (!env) {
    throw new Error("GitHub publishing is not configured.");
  }

  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", env.clientId);
  url.searchParams.set(
    "redirect_uri",
    `${new URL(request.url).origin}/api/github/connect/callback`
  );
  url.searchParams.set("scope", "repo read:user");
  url.searchParams.set("state", state);
  return url.toString();
}

export async function exchangeGitHubCode(
  request: Request,
  code: string
): Promise<GitHubSession> {
  const env = getGitHubAuthEnv();
  if (!env) {
    throw new Error("GitHub publishing is not configured.");
  }

  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: env.clientId,
      client_secret: env.clientSecret,
      code,
      redirect_uri: `${new URL(request.url).origin}/api/github/connect/callback`,
    }),
  });
  const tokenPayload = (await tokenResponse.json()) as GitHubTokenResponse;
  if (!tokenResponse.ok || !tokenPayload.access_token) {
    throw new Error(
      tokenPayload.error_description ??
        tokenPayload.error ??
        "GitHub token exchange failed."
    );
  }

  const scopes = (tokenPayload.scope ?? "")
    .split(",")
    .map((scope) => scope.trim())
    .filter(Boolean);
  const userResponse = await fetch("https://api.github.com/user", {
    headers: createGitHubApiHeaders(tokenPayload.access_token),
  });
  if (!userResponse.ok) {
    throw new Error("GitHub user lookup failed.");
  }
  const user = (await userResponse.json()) as GitHubUserResponse;
  const now = new Date().toISOString();
  const expiresAt =
    typeof tokenPayload.expires_in === "number"
      ? new Date(Date.now() + tokenPayload.expires_in * 1000).toISOString()
      : undefined;

  return {
    accessToken: tokenPayload.access_token,
    tokenType: tokenPayload.token_type ?? "bearer",
    scopes,
    expiresAt,
    connection: {
      provider: "github",
      githubUserId: String(user.id),
      login: user.login,
      avatarUrl: user.avatar_url,
      htmlUrl: user.html_url,
      connectedAt: now,
      updatedAt: now,
      permissionMode: "github-app",
      grantedScopes: scopes,
      status: "ready",
    },
  };
}

export function createGitHubApiHeaders(accessToken: string): HeadersInit {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${accessToken}`,
    "User-Agent": "Goose-Book",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

export async function createGitHubSessionCookie(
  session: GitHubSession
): Promise<{ name: string; value: string; maxAge: number }> {
  const env = getGitHubAuthEnv();
  if (!env) {
    throw new Error("GitHub publishing is not configured.");
  }

  return {
    name: SESSION_COOKIE,
    value: await sealSession(session, env.sessionSecret),
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function getGitHubStateCookieName(): string {
  return STATE_COOKIE;
}

export function getGitHubSessionCookieName(): string {
  return SESSION_COOKIE;
}

export function getGitHubConnectionStatus(
  session: GitHubSession | null
): GitHubConnectionStatus {
  if (!isGitHubAuthConfigured()) {
    return "error";
  }
  if (!session) {
    return "expired";
  }
  return session.connection.status;
}
