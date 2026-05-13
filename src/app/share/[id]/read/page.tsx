import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicReaderShell } from "@/components/share/PublicReaderShell";
import { APP_SITE_URL } from "@/constants/appRuntime";
import { createGooseHubEventSession } from "@/lib/server/goosehubAnalyticsStore";
import {
  getSharedStoryRecord,
  isReadableSharedStoryRecord,
} from "@/lib/server/shareStore";
import type { PublicShareRecord } from "@/types";

function toPublicPageRecord(record: PublicShareRecord): PublicShareRecord {
  const { revokeTokenHash: _revokeTokenHash, ...publicRecord } = record;
  return publicRecord;
}

export async function generateMetadata(
  props: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await props.params;
  const record = await getSharedStoryRecord(id);

  if (!isReadableSharedStoryRecord(record)) {
    return {
      title: "Share not found",
    };
  }

  const description = record.summary.slice(0, 150);
  const url = `${APP_SITE_URL}/share/${record.id}/read`;

  return {
    title: `${record.title} - Goose Book`,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: record.title,
      description,
      type: "article",
      publishedTime: record.publishedAt,
      authors: [record.author.displayName],
      url,
      images: [`${APP_SITE_URL}/api/shares/${record.id}/og`],
    },
    twitter: {
      card: "summary_large_image",
      title: record.title,
      description,
      images: [`${APP_SITE_URL}/api/shares/${record.id}/og`],
    },
  };
}

export default async function SharedStoryReadPage(
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;
  const record = await getSharedStoryRecord(id);

  if (!isReadableSharedStoryRecord(record)) {
    notFound();
  }

  const eventToken =
    record.visibility === "public"
      ? await createGooseHubEventSession(record.id)
      : undefined;

  return (
    <PublicReaderShell
      eventToken={eventToken}
      mode="read"
      record={toPublicPageRecord(record)}
    />
  );
}
