import type { BookProject, PublicShareRecord } from "@/types";

interface LineagePanelProps {
  compact?: boolean;
  item: Pick<
    BookProject | PublicShareRecord,
    "remixAttribution" | "remixPermission" | "sharedUniverse"
  >;
}

const PERMISSION_LABELS: Record<string, string> = {
  "no-remix": "No remix",
  "remix-allowed": "Remix allowed",
  "attribution-required": "Attribution required",
  "shared-universe-allowed": "Shared universe",
};

export function LineagePanel({ compact = false, item }: LineagePanelProps) {
  const attribution = item.remixAttribution;
  const universe = item.sharedUniverse;

  if (!attribution && !universe && !item.remixPermission) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-[#E8DED8] bg-white p-5">
      <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
        Open Lineage
      </div>
      {item.remixPermission && (
        <p className="mt-2 font-sans text-sm font-black text-[#2F2B28]">
          {PERMISSION_LABELS[item.remixPermission] ?? item.remixPermission}
        </p>
      )}
      {attribution && (
        <div className="mt-3 font-sans text-sm leading-6 text-[#7D746D]">
          <p>
            Forked from <strong>{attribution.sourceBookTitle}</strong> by{" "}
            <strong>{attribution.originalAuthor}</strong>.
          </p>
          {!compact && attribution.lineage.length > 0 && (
            <ol className="mt-3 space-y-2">
              {attribution.lineage.map((entry) => (
                <li key={`${entry.shareId}-${entry.forkedAt}`}>
                  {entry.title} / {entry.authorName}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      {universe && (
        <div className="mt-3 rounded-2xl bg-[#FFF5D6] p-3 font-sans text-sm leading-6 text-[#5F5751]">
          <p className="font-black text-[#2F2B28]">Shared Universe</p>
          {universe.loreSummary && <p className="mt-1">{universe.loreSummary}</p>}
          {universe.worldConstraints && (
            <p className="mt-1">{universe.worldConstraints}</p>
          )}
          <p className="mt-1 text-xs font-black uppercase tracking-[0.12em] text-[#E89B00]">
            {universe.contributionMode}
          </p>
        </div>
      )}
    </section>
  );
}
