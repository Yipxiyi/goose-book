import { NextResponse } from "next/server";
import { extractSourceContent } from "@/lib/server/contentExtraction";
import { validatePublicUrl } from "@/lib/server/urlSafety";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    manualText?: string;
    url?: string;
  };

  const manualText = body.manualText?.trim();
  if (manualText) {
    return NextResponse.json({
      sourceTitle: "Manual source",
      sourceSite: "Manual input",
      sourceUrl: body.url ?? "",
      content: manualText.slice(0, 12_000),
      manual: true,
    });
  }

  const validation = validatePublicUrl(body.url ?? "");
  if (!validation.ok || !validation.normalizedUrl) {
    return NextResponse.json(
      {
        error: validation.error ?? "Invalid URL.",
        manualTextAllowed: true,
      },
      { status: 400 }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(validation.normalizedUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Goose Book Import/0.2",
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          error: `Failed to fetch source: HTTP ${response.status}`,
          manualTextAllowed: true,
        },
        { status: 400 }
      );
    }

    const html = await response.text();
    const extracted = extractSourceContent(html, validation.normalizedUrl);
    return NextResponse.json(extracted);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to import source.",
        manualTextAllowed: true,
      },
      { status: 500 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
