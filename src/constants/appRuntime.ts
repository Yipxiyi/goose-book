import packageJson from "../../package.json";

export const APP_VERSION = packageJson.version;
export const APP_ENVIRONMENT = process.env.NODE_ENV ?? "development";
export const APP_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://goose-book.pages.dev";
