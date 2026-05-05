import { defineConfig } from "@playwright/test";

const useExternalServer = process.env.PLAYWRIGHT_USE_EXTERNAL_SERVER === "1";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  use: {
    baseURL: "http://127.0.0.1:3006",
    trace: "on-first-retry",
  },
  webServer: useExternalServer
    ? undefined
    : {
        command: "npm run serve:static",
        url: "http://127.0.0.1:3006",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
