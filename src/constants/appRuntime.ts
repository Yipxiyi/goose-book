import packageJson from "../../package.json";

export const APP_VERSION = packageJson.version;
export const APP_ENVIRONMENT = process.env.NODE_ENV ?? "development";
