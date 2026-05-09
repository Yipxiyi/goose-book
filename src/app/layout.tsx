import type { Metadata } from "next";
import "@fontsource/nunito/400.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/900.css";
import "./globals.css";
import { ClientLayout } from "@/components/layout/ClientLayout";
import { APP_SITE_URL } from "@/constants";

export const metadata: Metadata = {
  applicationName: "Goose Book",
  title: "Goose Book — 把好奇心变成故事",
  description:
    "输入任何好奇的问题，Goose Book 将其转化为引人入胜的故事。支持从 10 秒速览到 2 小时深度探索的五级分层阅读体验。",
  manifest: "/manifest.webmanifest",
  metadataBase: new URL(APP_SITE_URL),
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
