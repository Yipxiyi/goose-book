import { NextResponse } from "next/server";
import { extractSourceContent } from "@/lib/server/contentExtraction";
import { checkRateLimit, readJsonBody } from "@/lib/server/requestGuards";
import { assertPublicHostname, validatePublicUrl } from "@/lib/server/urlSafety";

const IMPORT_BODY_LIMIT_BYTES = 64 * 1024;
const IMPORT_RESPONSE_LIMIT_BYTES = 1024 * 1024;
const MAX_REDIRECTS = 3;

async function fetchPublicSource(
  initialUrl: string,
  signal: AbortSignal
): Promise<{ finalUrl: string; response: Response }> {
  let nextUrl = initialUrl;

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    const validation = validatePublicUrl(nextUrl);
    if (!validation.ok || !validation.normalizedUrl) {
      throw new Error(validation.error ?? "Invalid URL.");
    }

    await assertPublicHostname(validation.normalizedUrl);
    const response = await fetch(validation.normalizedUrl, {
      redirect: "manual",
      signal,
      headers: {
        "User-Agent": "Goose Book Import/0.2",
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        throw new Error("Redirect target is missing.");
      }
      nextUrl = new URL(location, validation.normalizedUrl).toString();
      continue;
    }

    return {
      finalUrl: validation.normalizedUrl,
      response,
    };
  }

  throw new Error("Too many redirects.");
}

async function readLimitedResponseText(response: Response): Promise<string> {
  const contentLength = Number(response.headers.get("content-length") ?? "0");
  if (contentLength > IMPORT_RESPONSE_LIMIT_BYTES) {
    throw new Error("Imported source is too large.");
  }

  if (!response.body) {
    return "";
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let receivedBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    receivedBytes += value.byteLength;
    if (receivedBytes > IMPORT_RESPONSE_LIMIT_BYTES) {
      throw new Error("Imported source is too large.");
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

export async function POST(request: Request) {
  const rateLimited = await checkRateLimit({
    limit: 60,
    request,
    scope: "import",
    windowSeconds: 60 * 60,
  });
  if (rateLimited) {
    return rateLimited;
  }

  let body: { manualText?: string; url?: string };
  try {
    body = await readJsonBody(request, IMPORT_BODY_LIMIT_BYTES);
  } catch {
    return NextResponse.json(
      { error: "Invalid or oversized request body.", manualTextAllowed: true },
      { status: 400 }
    );
  }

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
    const { finalUrl, response } = await fetchPublicSource(
      validation.normalizedUrl,
      controller.signal
    );

    if (!response.ok) {
      return NextResponse.json(
        {
          error: `Failed to fetch source: HTTP ${response.status}`,
          manualTextAllowed: true,
        },
        { status: 400 }
      );
    }

    const html = await readLimitedResponseText(response);
    const extracted = extractSourceContent(html, finalUrl);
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
