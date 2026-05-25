import { NextResponse } from "next/server";
import {
  buildGitHubConnectUrl,
  getGitHubStateCookieName,
  isGitHubAuthConfigured,
} from "@/lib/server/githubAuth";

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  if (!isGitHubAuthConfigured()) {
    return NextResponse.redirect(`${origin}/profile?github=unavailable`);
  }

  const state = crypto.randomUUID();
  const response = NextResponse.redirect(buildGitHubConnectUrl(request, state));
  response.cookies.set(getGitHubStateCookieName(), state, {
    httpOnly: true,
    maxAge: 10 * 60,
    path: "/",
    sameSite: "lax",
    secure: origin.startsWith("https://"),
  });
  return response;
}
