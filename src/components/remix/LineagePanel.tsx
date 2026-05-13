import type { BookProject, PublicShareRecord } from "@/types";

interface LineagePanelProps {
  compact?: boolean;
  item: Pick<
    BookProject | PublicShareRecord,
    "remixAttribution" | "remixPermission" | "sharedUniverse"
  >;
  lang?: "zh" | "en";
}

const PERMISSION_LABELS: Record<string, { zh: string; en: string }> = {
  "no-remix": { zh: "不开放改编", en: "No remix" },
  "remix-allowed": { zh: "允许改编", en: "Remix allowed" },
  "attribution-required": { zh: "允许改编，需署名", en: "Attribution required" },
  "shared-universe-allowed": { zh: "开放共享宇宙", en: "Shared universe" },
};

export function LineagePanel({
  compact = false,
  item,
  lang = "en",
}: LineagePanelProps) {
  const attribution = item.remixAttribution;
  const universe = item.sharedUniverse;

  if (!attribution && !universe && !item.remixPermission) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-[#E8DED8] bg-white p-5">
      <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
        {lang === "zh" ? "开放血缘" : "Open Lineage"}
      </div>
      {item.remixPermission && (
        <p className="mt-2 font-sans text-sm font-black text-[#2F2B28]">
          {PERMISSION_LABELS[item.remixPermission]?.[lang] ?? item.remixPermission}
        </p>
      )}
      {attribution && (
        <div className="mt-3 font-sans text-sm leading-6 text-[#7D746D]">
          <p>
            {lang === "zh" ? "改编自" : "Forked from"}{" "}
            <strong>{attribution.sourceBookTitle}</strong>{" "}
            {lang === "zh" ? "，原作者" : "by"}{" "}
            <strong>{attribution.originalAuthor}</strong>
            {lang === "zh" ? "。" : "."}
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
          <p className="font-black text-[#2F2B28]">
            {lang === "zh" ? "共享宇宙" : "Shared Universe"}
          </p>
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
