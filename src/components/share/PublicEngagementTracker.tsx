"use client";

import { useEffect, useRef } from "react";
import type { GooseHubAnalyticsEvent } from "@/types";

interface PublicEngagementTrackerProps {
  eventToken?: string;
  shareId: string;
}

function recordEvent(
  shareId: string,
  event: GooseHubAnalyticsEvent,
  eventToken?: string
) {
  if (!eventToken) {
    return;
  }

  void fetch("/api/goosehub/events", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    keepalive: true,
    body: JSON.stringify({ shareId, event, token: eventToken }),
  });
}

export function recordPublicEngagement(
  shareId: string,
  event: GooseHubAnalyticsEvent,
  eventToken?: string
) {
  recordEvent(shareId, event, eventToken);
}

export function PublicEngagementTracker({
  eventToken,
  shareId,
}: PublicEngagementTrackerProps) {
  const completedRef = useRef(false);

  useEffect(() => {
    const readKey = `goosehub-read:${shareId}`;
    try {
      if (!sessionStorage.getItem(readKey)) {
        sessionStorage.setItem(readKey, "1");
        recordEvent(shareId, "read", eventToken);
      }
    } catch {
      recordEvent(shareId, "read", eventToken);
    }

    const handleScroll = () => {
      if (completedRef.current) {
        return;
      }

      const scrollBottom = window.scrollY + window.innerHeight;
      const threshold = document.documentElement.scrollHeight * 0.82;
      if (scrollBottom >= threshold) {
        completedRef.current = true;
        recordEvent(shareId, "complete", eventToken);
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, [eventToken, shareId]);

  return null;
}
