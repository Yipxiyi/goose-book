import type { Metadata } from "next";
import "@fontsource/nunito/400.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/900.css";
import "./globals.css";
import { ClientLayout } from "@/components/layout/ClientLayout";
import { APP_SITE_URL } from "@/constants";

const ICON_VERSION = "20260509";
const iconUrl = (path: string) => `${path}?v=${ICON_VERSION}`;

export const metadata: Metadata = {
  applicationName: "Goose Book",
  title: "故思书 — 把好奇心变成故事",
  description:
    "输入任何好奇的问题，Goose Book 将其转化为引人入胜的故事。支持从 10 秒速览到 2 小时深度探索的五级分层阅读体验。",
  manifest: "/manifest.webmanifest",
  metadataBase: new URL(APP_SITE_URL),
  icons: {
    icon: [
      {
        url: iconUrl("/favicon.ico"),
        sizes: "16x16 32x32",
        type: "image/x-icon",
      },
      {
        url: iconUrl("/favicon-32.png"),
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: iconUrl("/favicon-16.png"),
        sizes: "16x16",
        type: "image/png",
      },
      {
        url: iconUrl("/favicon.png"),
        sizes: "1024x1024",
        type: "image/png",
      },
      {
        url: iconUrl("/icons/icon-192.png"),
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: iconUrl("/icons/icon-512.png"),
        sizes: "512x512",
        type: "image/png",
      },
    ],
    shortcut: [
      {
        url: iconUrl("/favicon.ico"),
      },
    ],
    apple: [
      {
        url: iconUrl("/apple-icon.png"),
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh" suppressHydrationWarning>
      <body>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
