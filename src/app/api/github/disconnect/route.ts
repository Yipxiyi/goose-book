import { NextResponse } from "next/server";
import { getGitHubSessionCookieName } from "@/lib/server/githubAuth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(getGitHubSessionCookieName(), "", {
    maxAge: 0,
    path: "/",
  });
  return response;
}
