import { defineConfig } from "@playwright/test";

const useExternalServer = process.env.PLAYWRIGHT_USE_EXTERNAL_SERVER === "1";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  use: {
    baseURL: "http://127.0.0.1:3005",
    trace: "on-first-retry",
  },
  webServer: useExternalServer
    ? undefined
    : {
        command: "npm run start -- --hostname 127.0.0.1 --port 3005",
        url: "http://127.0.0.1:3005",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
