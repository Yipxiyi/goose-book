import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Goose Book",
    short_name: "Goose Book",
    description:
      "把好奇心变成书，支持多层阅读、离线阅读与跨设备同步的故事收藏空间。",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F8F5EC",
    theme_color: "#F59E0B",
    lang: "zh-CN",
    categories: ["education", "books"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
