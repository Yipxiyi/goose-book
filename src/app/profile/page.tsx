"use client";

import { CloudSyncPanel } from "@/components/sync/CloudSyncPanel";
import { GitHubPublishingCard } from "@/components/publishing/GitHubPublishingCard";

export default function ProfilePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-6">
        <CloudSyncPanel />
        <GitHubPublishingCard />
      </div>
    </main>
  );
}
