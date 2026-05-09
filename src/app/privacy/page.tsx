"use client";

import Link from "next/link";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";

export default function PrivacyPage() {
  const { preferences } = usePreferencesStore();
  const lang = preferences.uiLanguage;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="font-sans text-sm font-black text-[#E89B00] hover:text-[#2F2B28]"
      >
        {lang === "zh" ? "返回首页" : "Back home"}
      </Link>
      <h1 className="mt-6 font-sans text-4xl font-black text-[#2F2B28] dark:text-gray-100">
        {lang === "zh" ? "隐私政策" : "Privacy Policy"}
      </h1>
      <div className="mt-6 space-y-5 font-sans text-sm leading-7 text-[#7D746D] dark:text-gray-300">
        <p>
          {lang === "zh"
            ? "Goose Book 默认在本地运行。未登录云同步时，你的故事、阅读进度、收藏和设置保存在当前浏览器的本地存储中。"
            : "Goose Book runs locally by default. Without cloud sync, your stories, reading progress, favorites, and settings stay in this browser's local storage."}
        </p>
        <p>
          {lang === "zh"
            ? "当你选择邮箱登录云同步时，故事数据会同步到 Goose Book 官方 Supabase 项目。API Key 不会进入云端快照。"
            : "When you sign in with email cloud sync, story data is synced to the official Goose Book Supabase project. API keys are not included in cloud snapshots."}
        </p>
        <p>
          {lang === "zh"
            ? "故事生成请求会从你的浏览器发送到你配置的 LLM 服务商。对应服务商可能按自己的政策处理请求内容。"
            : "Story generation requests are sent from your browser to the LLM provider you configure. That provider may process request content under its own policies."}
        </p>
      </div>
    </main>
  );
}
