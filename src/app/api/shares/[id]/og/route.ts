import {
  getSharedStoryRecord,
  isReadableSharedStoryRecord,
} from "@/lib/server/shareStore";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const record = await getSharedStoryRecord(id);

  if (!isReadableSharedStoryRecord(record)) {
    return new Response("Not found", {
      status: 404,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  }
  const readingMinutes = Math.max(1, Math.round(record.readingTime / 60));

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <rect width="1200" height="630" fill="#FEFCF9" />
      <rect x="54" y="50" width="1092" height="530" rx="34" fill="#F6F1EE" stroke="#E8DED8" />
      <rect x="94" y="92" width="238" height="446" rx="28" fill="#2F2B28" />
      <text x="128" y="144" fill="#FBB929" font-size="22" font-weight="800" font-family="Inter, Arial, sans-serif" letter-spacing="4">GOOSE BOOK</text>
      <text x="128" y="420" fill="#FFFFFF" font-size="42" font-weight="700" font-family="Georgia, serif">${escapeXml(
        record.title
      ).slice(0, 42)}</text>
      <text x="378" y="132" fill="#E89B00" font-size="24" font-weight="800" font-family="Inter, Arial, sans-serif" letter-spacing="4">PUBLIC READING EDITION</text>
      <text x="378" y="222" fill="#2F2B28" font-size="58" font-weight="700" font-family="Georgia, serif">${escapeXml(
        record.title
      ).slice(0, 58)}</text>
      <text x="378" y="286" fill="#7D746D" font-size="28" font-family="Inter, Arial, sans-serif">by ${escapeXml(
        record.author.displayName
      )} · ${readingMinutes} min · ${escapeXml(record.narrativeStyle)}</text>
      <foreignObject x="378" y="330" width="690" height="150">
        <div xmlns="http://www.w3.org/1999/xhtml" style="font-family: Georgia, serif; color: #4F4741; font-size: 30px; line-height: 1.45;">
          ${escapeXml(record.summary).slice(0, 230)}
        </div>
      </foreignObject>
      <text x="378" y="526" fill="#7D746D" font-size="22" font-family="Inter, Arial, sans-serif">${escapeXml(
        new Date(record.publishedAt).toISOString().slice(0, 10)
      )}</text>
    </svg>
  `;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=60, s-maxage=60",
    },
  });
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
