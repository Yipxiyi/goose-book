import { createGooseAppIcon } from "@/lib/pwa/icon";

export const runtime = "edge";

export function GET() {
  return createGooseAppIcon(192);
}
