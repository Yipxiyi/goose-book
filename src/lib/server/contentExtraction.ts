import { DOMParser } from "linkedom";

export interface ExtractedSourceContent {
  content: string;
  sourceSite: string;
  sourceTitle: string;
  sourceUrl: string;
}

const MAX_CONTENT_LENGTH = 12_000;

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function trimContent(value: string): string {
  return normalizeWhitespace(value).slice(0, MAX_CONTENT_LENGTH);
}

export function extractSourceContent(
  html: string,
  sourceUrl: string
): ExtractedSourceContent {
  const document = new DOMParser().parseFromString(html, "text/html");
  const title =
    normalizeWhitespace(document.querySelector("title")?.textContent ?? "") ||
    new URL(sourceUrl).hostname;
  const site =
    normalizeWhitespace(
      document.querySelector('meta[property="og:site_name"]')?.getAttribute("content") ??
        document.querySelector('meta[name="application-name"]')?.getAttribute(
          "content"
        ) ??
        new URL(sourceUrl).hostname
    ) || new URL(sourceUrl).hostname;

  const candidateSelectors = [
    "article",
    "main",
    "[role='main']",
    ".article",
    ".post",
    ".content",
    ".entry-content",
    "body",
  ];

  let bestText = "";

  for (const selector of candidateSelectors) {
    const text = trimContent(
      document.querySelector(selector)?.textContent ?? ""
    );
    if (text.length > bestText.length) {
      bestText = text;
    }
  }

  return {
    sourceUrl,
    sourceTitle: title,
    sourceSite: site,
    content: bestText,
  };
}
