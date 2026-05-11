"use client";

import Image from "next/image";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";

export default function OfflinePage() {
  const { preferences } = usePreferencesStore();
  const lang = preferences.uiLanguage;

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col justify-center px-6 py-16">
      <div className="rounded-[28px] border border-gray-200 bg-white p-8 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <Image
          src="/brand/logo.png"
          alt="Goose Book"
          width={64}
          height={64}
          className="mb-4 h-16 w-16 rounded-2xl"
        />
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
          {lang === "zh" ? "你现在处于离线状态" : "You are offline"}
        </h1>
        <p className="mt-4 text-base leading-7 text-gray-600 dark:text-gray-300">
          {lang === "zh"
            ? "Goose Book 仍然可以打开你已经读过的故事、旅程和本地设置，但新的故事生成、链接导入和云同步需要恢复网络后才能继续。"
            : "Goose Book can still open stories, journey data, and local settings you have already cached, but new generation, link imports, and cloud sync resume after the network returns."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="/"
            className="rounded-xl bg-goose-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-goose-600"
          >
            {lang === "zh" ? "返回首页" : "Back home"}
          </a>
          <a
            href="/settings?tab=journey"
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            {lang === "zh" ? "打开旅程" : "Open Journey"}
          </a>
        </div>
      </div>
    </div>
  );
}
