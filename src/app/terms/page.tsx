"use client";

import Link from "next/link";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";

export default function TermsPage() {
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
        {lang === "zh" ? "用户协议" : "Terms of Use"}
      </h1>
      <div className="mt-6 space-y-5 font-sans text-sm leading-7 text-[#7D746D] dark:text-gray-300">
        <p>
          {lang === "zh"
            ? "Goose Book 用于把用户的好奇问题转化为故事化阅读内容。请不要把生成内容视为专业、法律、医疗或财务建议。"
            : "Goose Book turns curiosity prompts into story-like reading. Generated content should not be treated as professional, legal, medical, or financial advice."}
        </p>
        <p>
          {lang === "zh"
            ? "你需要自行配置并承担 LLM API 使用成本。Goose Book 只提供前端体验和可选云同步服务。"
            : "You are responsible for configuring and paying for any LLM API usage. Goose Book provides the frontend experience and optional cloud sync."}
        </p>
        <p>
          {lang === "zh"
            ? "你可以随时选择本地运行或云同步。删除浏览器本地数据或退出云同步前，请自行确认是否需要导出备份。"
            : "You can choose local mode or cloud sync at any time. Before clearing local browser data or signing out of cloud sync, decide whether you need an export or backup."}
        </p>
      </div>
    </main>
  );
}
