import {
  clearGitHubConnection,
  saveGitHubConnection,
} from "@/lib/storage";
import type { GitHubConnection, GitHubConnectionStatus } from "@/types";

export interface GitHubConnectionSnapshot {
  configured: boolean;
  connection: GitHubConnection | null;
  status: GitHubConnectionStatus;
}

export async function getGitHubConnectionSnapshot(): Promise<GitHubConnectionSnapshot> {
  const response = await fetch("/api/github/connection", {
    method: "GET",
  });
  const snapshot = (await response.json()) as GitHubConnectionSnapshot;

  if (snapshot.connection) {
    await saveGitHubConnection(snapshot.connection);
  }

  return snapshot;
}

export function startGitHubConnection(): void {
  window.location.href = "/api/github/connect/start";
}

export async function disconnectGitHubConnection(): Promise<void> {
  await fetch("/api/github/disconnect", {
    method: "POST",
  });
  await clearGitHubConnection();
}

export async function testGitHubConnection(): Promise<GitHubConnection> {
  const response = await fetch("/api/github/connection/test", {
    method: "POST",
  });
  const payload = (await response.json().catch(() => ({}))) as {
    connection?: GitHubConnection;
    error?: string;
  };

  if (!response.ok || !payload.connection) {
    throw new Error(payload.error ?? "GitHub permission test failed.");
  }

  await saveGitHubConnection(payload.connection);
  return payload.connection;
}
