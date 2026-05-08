import { createGooseAppIcon } from "@/lib/pwa/icon";

export function GET() {
  return createGooseAppIcon(512);
}
