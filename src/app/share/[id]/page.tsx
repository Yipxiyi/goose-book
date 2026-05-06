import type { Metadata } from "next";
import Link from "next/link";
import { getSharedStoryRecord } from "@/lib/server/shareStore";

export async function generateMetadata(
  props: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await props.params;
  const record = await getSharedStoryRecord(id);

  if (!record || record.revokedAt) {
    return {
      title: "Share not found",
    };
  }

  return {
    title: record.title,
    description: record.eggSummary.slice(0, 120),
    openGraph: {
      title: record.title,
      description: record.eggSummary.slice(0, 120),
      type: "article",
      images: [`/api/shares/${record.id}/og`],
    },
  };
}

export default async function SharedStoryPage(
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;
  const record = await getSharedStoryRecord(id);

  if (!record || record.revokedAt) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="mb-4 text-3xl font-bold text-gray-800">Share unavailable</h1>
        <p className="text-gray-600">
          This share link has been revoked or no longer exists.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 text-sm font-sans text-goose-700">Goose Book Share</div>
      <h1 className="mb-3 text-4xl font-bold text-gray-900">{record.title}</h1>
      <div className="mb-2 text-sm text-gray-500">
        Shared layer {record.sharedLayer} · {record.narrativeStyle}
      </div>
      <div className="mb-8 text-sm text-gray-500">
        Generated {new Date(record.generatedAt).toLocaleString("en-US")}
      </div>
      <section className="mb-8 rounded-2xl border border-goose-200 bg-goose-50 p-5">
        <div className="mb-2 text-xs font-sans uppercase tracking-[0.18em] text-goose-700">
          Egg Summary
        </div>
        <p className="text-gray-700">{record.eggSummary}</p>
      </section>
      <article className="prose prose-gray max-w-none whitespace-pre-wrap">
        {record.content}
      </article>
      {(record.sourceUrl || record.sourceTitle || record.sourceSite) && (
        <section className="mt-10 rounded-2xl border border-gray-200 bg-white p-5">
          <div className="mb-2 text-sm font-semibold text-gray-800">Source</div>
          {record.sourceUrl ? (
            <Link
              href={record.sourceUrl}
              className="text-goose-700 underline"
              target="_blank"
            >
              {record.sourceTitle ?? record.sourceUrl}
            </Link>
          ) : (
            <div className="text-gray-600">
              {record.sourceTitle ?? record.sourceSite}
            </div>
          )}
          <p className="mt-3 text-sm text-gray-500">
            Facts come from the source where possible. Narrative framing and
            interpretation are still model-generated and may need further review.
          </p>
        </section>
      )}
    </div>
  );
}
