"use client";

import { BookmarkSimple, ShareNetwork } from "@phosphor-icons/react";
import { recordPublicEngagement } from "./PublicEngagementTracker";

interface PublicReaderActionsProps {
  eventToken?: string;
  shareId: string;
  shareUrl: string;
  title: string;
}

export function PublicReaderActions({
  eventToken,
  shareId,
  shareUrl,
  title,
}: PublicReaderActionsProps) {
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <a
        href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(
          shareUrl
        )}&text=${encodeURIComponent(title)}`}
        onClick={() => recordPublicEngagement(shareId, "share", eventToken)}
        className="inline-flex items-center gap-2 rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28]"
      >
        <ShareNetwork size={17} weight="bold" />
        Share
      </a>
      <a
        href={`mailto:?subject=${encodeURIComponent(
          title
        )}&body=${encodeURIComponent(shareUrl)}`}
        onClick={() => recordPublicEngagement(shareId, "save", eventToken)}
        className="inline-flex items-center gap-2 rounded-full border border-[#E8DED8] bg-white px-4 py-2 font-sans text-sm font-black text-[#2F2B28]"
      >
        <BookmarkSimple size={17} weight="bold" />
        Save Link
      </a>
    </div>
  );
}
