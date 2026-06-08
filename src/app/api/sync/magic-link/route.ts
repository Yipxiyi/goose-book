import { NextResponse } from "next/server";
import { getHostedSyncConfig } from "@/lib/config/hostedSync";
import { requestMagicLink } from "@/lib/services/supabaseSync";
import { readJsonBody } from "@/lib/server/requestGuards";

export const dynamic = "force-dynamic";

const BODY_LIMIT_BYTES = 4096;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const email = value.trim();
  return EMAIL_PATTERN.test(email) ? email : null;
}

function resolveRedirectUrl(request: Request, redirectTo: unknown): string | null {
  const origin = new URL(request.url).origin;
  const value = typeof redirectTo === "string" ? redirectTo : "/profile?sync=callback";
  const url = new URL(value, origin);

  if (url.origin !== origin || url.pathname !== "/profile") {
    return null;
  }

  return url.toString();
}

function getSyncUnavailableMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";

  if (/failed to fetch|load failed|network|fetch failed/i.test(message)) {
    return "Official cloud sync is temporarily unreachable. Local data remains available on this device.";
  }

  return message || "Failed to send sign-in link.";
}

export async function POST(request: Request) {
  let body: { email?: unknown; redirectTo?: unknown };
  try {
    body = await readJsonBody(request, BODY_LIMIT_BYTES);
  } catch {
    return NextResponse.json(
      { error: "Invalid or oversized request body." },
      { status: 400 }
    );
  }

  const email = normalizeEmail(body.email);
  if (!email) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  const redirectTo = resolveRedirectUrl(request, body.redirectTo);
  if (!redirectTo) {
    return NextResponse.json(
      { error: "Invalid sign-in redirect." },
      { status: 400 }
    );
  }

  try {
    await requestMagicLink(getHostedSyncConfig(), email, redirectTo);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: getSyncUnavailableMessage(error) },
      { status: 502 }
    );
  }
}
