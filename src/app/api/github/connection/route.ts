import { NextResponse } from "next/server";
import {
  getGitHubConnectionStatus,
  isGitHubAuthConfigured,
  readGitHubSession,
} from "@/lib/server/githubAuth";

export async function GET(request: Request) {
  if (!isGitHubAuthConfigured()) {
    return NextResponse.json({
      configured: false,
      connection: null,
      status: "error",
    });
  }

  const session = await readGitHubSession(request);
  return NextResponse.json({
    configured: true,
    connection: session?.connection ?? null,
    status: getGitHubConnectionStatus(session),
  });
}
