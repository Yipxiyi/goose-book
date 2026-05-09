import { getHostedSyncConfig } from "@/lib/config/hostedSync";

describe("hosted sync config", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("uses the official Supabase service when build env vars are absent", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const config = getHostedSyncConfig();

    expect(config.projectUrl).toBe("https://lnsnhrpgtlqjtvqhmhic.supabase.co");
    expect(config.publishableKey).toBe(
      "sb_publishable_70mCmiIC9kgr8BbP_wd8Fw_ZuEcLnxd"
    );
    expect(config.tableName).toBe("user_snapshots");
  });

  it("lets deployment env vars override the official fallback", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-from-env";

    const config = getHostedSyncConfig();

    expect(config.projectUrl).toBe("https://example.supabase.co");
    expect(config.publishableKey).toBe("publishable-from-env");
  });

  it("treats empty deployment env vars as missing", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "";

    const config = getHostedSyncConfig();

    expect(config.projectUrl).toBe("https://lnsnhrpgtlqjtvqhmhic.supabase.co");
    expect(config.publishableKey).toBe(
      "sb_publishable_70mCmiIC9kgr8BbP_wd8Fw_ZuEcLnxd"
    );
  });
});
