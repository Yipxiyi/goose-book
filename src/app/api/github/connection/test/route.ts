import { NextResponse } from "next/server";
import {
  createGitHubApiHeaders,
  readGitHubSession,
} from "@/lib/server/githubAuth";

export async function POST(request: Request) {
  const session = await readGitHubSession(request);
  if (!session) {
    return NextResponse.json(
      { status: "expired", error: "GitHub connection needs refresh." },
      { status: 401 }
    );
  }

  const response = await fetch("https://api.github.com/user", {
    headers: createGitHubApiHeaders(session.accessToken),
  });
  if (!response.ok) {
    return NextResponse.json(
      { status: "error", error: "GitHub permission test failed." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    status: "ready",
    connection: {
      ...session.connection,
      status: "ready",
      updatedAt: new Date().toISOString(),
    },
  });
}
