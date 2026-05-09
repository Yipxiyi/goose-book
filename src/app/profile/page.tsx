"use client";

import Link from "next/link";
import { CloudSyncPanel } from "@/components/sync/CloudSyncPanel";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";

export default function ProfilePage() {
  const { preferences } = usePreferencesStore();

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 rounded-[28px] border border-[#E8DED8] bg-white p-6 shadow-[0_18px_48px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900 sm:p-8">
        <div>
          <p className="font-sans text-sm font-black uppercase tracking-wide text-[#E89B00]">
            {preferences.uiLanguage === "zh" ? "个人中心" : "Personal center"}
          </p>
          <h1 className="mt-2 font-sans text-3xl font-black text-[#2F2B28] dark:text-gray-100 sm:text-4xl">
            {preferences.uiLanguage === "zh"
              ? "你的故事书柜"
              : "Your story shelf"}
          </h1>
          <p className="mt-3 max-w-2xl font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
            {preferences.uiLanguage === "zh"
              ? "默认保持本地运行。准备跨设备阅读时，可以在这里登录 Goose Book 官方云同步。"
              : "Goose Book stays local by default. When you want cross-device reading, sign in to the official cloud sync service here."}
          </p>
        </div>
        <div>
          <Link
            href="/settings"
            className="inline-flex rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          >
            {preferences.uiLanguage === "zh" ? "打开设置" : "Open settings"}
          </Link>
        </div>
      </div>

      <CloudSyncPanel />
    </main>
  );
}
