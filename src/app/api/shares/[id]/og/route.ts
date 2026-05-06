import { getSharedStoryRecord } from "@/lib/server/shareStore";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const record = await getSharedStoryRecord(id);

  if (!record || record.revokedAt) {
    return new Response("Not found", { status: 404 });
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <rect width="1200" height="630" fill="#FEFCF9" />
      <rect x="48" y="48" width="1104" height="534" rx="28" fill="#FFF8F0" stroke="#FFE0B8" />
      <text x="88" y="122" fill="#E8872B" font-size="28" font-family="Inter, Arial, sans-serif">Goose Book</text>
      <text x="88" y="196" fill="#1F2937" font-size="52" font-weight="700" font-family="Georgia, serif">${escapeXml(
        record.title
      ).slice(0, 72)}</text>
      <text x="88" y="264" fill="#6B7280" font-size="28" font-family="Inter, Arial, sans-serif">Layer ${record.sharedLayer} · ${escapeXml(
        record.narrativeStyle
      )}</text>
      <foreignObject x="88" y="304" width="1024" height="210">
        <div xmlns="http://www.w3.org/1999/xhtml" style="font-family: Inter, Arial, sans-serif; color: #374151; font-size: 30px; line-height: 1.45;">
          ${escapeXml(record.eggSummary).slice(0, 280)}
        </div>
      </foreignObject>
    </svg>
  `;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=600",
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
