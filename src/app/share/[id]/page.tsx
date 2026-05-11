import type { Metadata } from "next";
import { PublicReaderShell } from "@/components/share/PublicReaderShell";
import { APP_SITE_URL } from "@/constants/appRuntime";
import {
  getSharedStoryRecord,
  isReadableSharedStoryRecord,
} from "@/lib/server/shareStore";
import { createGooseHubEventSession } from "@/lib/server/goosehubAnalyticsStore";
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
  const url = `${APP_SITE_URL}/share/${record.id}`;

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

export default async function SharedStoryPage(
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;
  const record = await getSharedStoryRecord(id);

  if (!isReadableSharedStoryRecord(record)) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-3xl flex-col justify-center px-4 py-16">
        <div className="rounded-2xl border border-[#E8DED8] bg-white p-8">
          <div className="font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
            Goose Book
          </div>
          <h1 className="mt-3 font-serif text-4xl font-bold text-[#2F2B28]">
            Share unavailable
          </h1>
          <p className="mt-4 font-sans text-sm leading-6 text-[#7D746D]">
            This public reading link has been revoked or no longer exists.
          </p>
        </div>
      </main>
    );
  }

  const eventToken =
    record.visibility === "public"
      ? await createGooseHubEventSession(record.id)
      : undefined;

  return (
    <PublicReaderShell
      eventToken={eventToken}
      record={toPublicPageRecord(record)}
    />
  );
}
