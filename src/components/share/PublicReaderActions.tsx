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
        className="gb-button-primary rounded-full"
      >
        <ShareNetwork size={17} weight="bold" />
        Share
      </a>
      <a
        href={`mailto:?subject=${encodeURIComponent(
          title
        )}&body=${encodeURIComponent(shareUrl)}`}
        onClick={() => recordPublicEngagement(shareId, "save", eventToken)}
        className="gb-button-secondary rounded-full"
      >
        <BookmarkSimple size={17} weight="bold" />
        Save Link
      </a>
    </div>
  );
}
