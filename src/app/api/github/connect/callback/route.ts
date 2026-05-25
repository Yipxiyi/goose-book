import { NextResponse } from "next/server";
import {
  createGitHubSessionCookie,
  exchangeGitHubCode,
  getGitHubSessionCookieName,
  getGitHubStateCookieName,
} from "@/lib/server/githubAuth";

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie") ?? "";
  return header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expectedState = readCookie(request, getGitHubStateCookieName());

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${origin}/profile?github=state-error`);
  }

  try {
    const session = await exchangeGitHubCode(request, code);
    const sessionCookie = await createGitHubSessionCookie(session);
    const response = NextResponse.redirect(`${origin}/profile?github=connected`);
    response.cookies.set(sessionCookie.name, sessionCookie.value, {
      httpOnly: true,
      maxAge: sessionCookie.maxAge,
      path: "/",
      sameSite: "lax",
      secure: origin.startsWith("https://"),
    });
    response.cookies.set(getGitHubStateCookieName(), "", {
      maxAge: 0,
      path: "/",
    });
    return response;
  } catch {
    const response = NextResponse.redirect(`${origin}/profile?github=error`);
    response.cookies.set(getGitHubSessionCookieName(), "", {
      maxAge: 0,
      path: "/",
    });
    response.cookies.set(getGitHubStateCookieName(), "", {
      maxAge: 0,
      path: "/",
    });
    return response;
  }
}
