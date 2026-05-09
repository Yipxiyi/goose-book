import type { SyncProviderConfig } from "@/types";

const OFFICIAL_SUPABASE_URL = "https://lnsnhrpgtlqjtvqhmhic.supabase.co";
const OFFICIAL_SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_70mCmiIC9kgr8BbP_wd8Fw_ZuEcLnxd";

function getEnvValue(value: string | undefined, fallback: string): string {
  return value?.trim() ? value : fallback;
}

export function getHostedSyncConfig(): SyncProviderConfig {
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  return {
    projectUrl: getEnvValue(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      OFFICIAL_SUPABASE_URL
    ),
    publishableKey: getEnvValue(
      publishableKey,
      OFFICIAL_SUPABASE_PUBLISHABLE_KEY
    ),
    tableName: "user_snapshots",
  };
}
