"use client";

import { memo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MobileBottomBar,
  MobileNavigationHeader,
  Navigation,
} from "./Navigation";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { startCloudSyncScheduler } from "@/lib/services/cloudSyncScheduler";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import { useStoryStore } from "@/lib/stores/storyStore";

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoaded = usePreferencesStore((state) => state.isLoaded);
  const uiLanguage = usePreferencesStore(
    (state) => state.preferences.uiLanguage
  );
  const theme = usePreferencesStore((state) => state.preferences.theme);
  const loadPreferences = usePreferencesStore((state) => state.loadPreferences);
  const refreshStorageMode = usePreferencesStore(
    (state) => state.refreshStorageMode
  );
  const setTheme = usePreferencesStore((state) => state.setTheme);
  const t = usePreferencesStore((state) => state.t);
  const loadDailyCuriosities = useStoryStore(
    (state) => state.loadDailyCuriosities
  );
  const loadDailyDriftState = useStoryStore(
    (state) => state.loadDailyDriftState
  );
  const loadFavorites = useStoryStore((state) => state.loadFavorites);
  const loadHistory = useStoryStore((state) => state.loadHistory);
  const loadJournal = useStoryStore((state) => state.loadJournal);
  const loadKnowledgeGraphs = useStoryStore(
    (state) => state.loadKnowledgeGraphs
  );
  const loadLearningPaths = useStoryStore((state) => state.loadLearningPaths);
  const loadShelves = useStoryStore((state) => state.loadShelves);
  const loadStories = useStoryStore((state) => state.loadStories);
  const loadTopicSubmissions = useStoryStore(
    (state) => state.loadTopicSubmissions
  );

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  useEffect(() => {
    return startCloudSyncScheduler(async () => {
      await Promise.all([
        loadPreferences(),
        loadStories(),
        loadHistory(),
        loadFavorites(),
        loadJournal(),
        loadDailyCuriosities(),
        loadDailyDriftState(),
        loadTopicSubmissions(),
        loadKnowledgeGraphs(),
        loadLearningPaths(),
        loadShelves(),
        refreshStorageMode(),
      ]);
    });
  }, [
    loadDailyCuriosities,
    loadDailyDriftState,
    loadFavorites,
    loadHistory,
    loadJournal,
    loadKnowledgeGraphs,
    loadLearningPaths,
    loadPreferences,
    loadShelves,
    loadStories,
    loadTopicSubmissions,
    refreshStorageMode,
  ]);

  // Update html lang attribute when language changes
  useEffect(() => {
    if (isLoaded) {
      document.documentElement.lang = uiLanguage;
      document.title = t("app.title");
    }
  }, [isLoaded, uiLanguage, t]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      theme !== "system"
    ) {
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => setTheme("system");
    mediaQuery.addEventListener("change", handleChange);

    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [theme, setTheme]);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          registrations.forEach((registration) => {
            void registration.unregister();
          })
        )
        .catch(() => undefined);
      return;
    }

    void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-warm-50 dark:bg-gray-900">
        <div className="text-center">
          <Image
            src="/brand/logo.png"
            alt="Goose Book"
            width={56}
            height={56}
            className="mx-auto mb-4 h-14 w-14 rounded-2xl"
          />
          <div className="text-gray-500 dark:text-gray-400 font-sans">
            {t("general.loading")}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <MobileNavigationHeader />
      <main className="flex-1">
        <ErrorBoundary>
          <div key={pathname} className="page-transition pb-24 md:pb-0">
            {children}
          </div>
        </ErrorBoundary>
      </main>
      <GlobalFooter />
      <MobileBottomBar />
    </div>
  );
}

const GlobalFooter = memo(function GlobalFooter() {
  const pathname = usePathname();
  const uiLanguage = usePreferencesStore(
    (state) => state.preferences.uiLanguage
  );
  const year = new Date().getFullYear();
  const hidden =
    pathname.startsWith("/explore") ||
    pathname.startsWith("/reader") ||
    pathname.startsWith("/workspace") ||
    pathname.startsWith("/library") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/journey") ||
    pathname.startsWith("/graph") ||
    pathname.startsWith("/share/");

  if (hidden) {
    return null;
  }

  return (
    <footer className="hidden border-t border-[#E8DED8] px-4 py-8 font-sans text-sm text-[#7D746D] dark:border-gray-800 dark:text-gray-400 sm:px-6 md:block lg:px-8">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
          <Image
            src="/brand/favicon.png"
            alt="Goose Book"
            width={48}
            height={48}
            className="h-12 w-12 shrink-0 rounded-2xl"
          />
          <div>
            <div className="font-black text-[#2F2B28] dark:text-gray-100">
              {uiLanguage === "zh" ? "故思书" : "Goose Book"}
            </div>
            <div className="mt-1">
              {uiLanguage === "zh"
                ? "把好奇心变成书"
                : "Turn curiosity into books"}
            </div>
            <div className="mt-1 text-xs text-[#9B918A] dark:text-gray-500">
              © {year} Goose Book. All rights reserved.
            </div>
          </div>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-end sm:gap-3">
          {[
            ["/explore", uiLanguage === "zh" ? "探索" : "Explore"],
            ["/library", uiLanguage === "zh" ? "书架" : "Shelves"],
            ["/settings?tab=journey", uiLanguage === "zh" ? "旅程" : "Journey"],
            ["/profile", uiLanguage === "zh" ? "个人中心" : "Profile"],
            ["/privacy", uiLanguage === "zh" ? "隐私政策" : "Privacy"],
            ["/terms", uiLanguage === "zh" ? "用户协议" : "Terms"],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="rounded-full border border-transparent px-3 py-2 text-center transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:hover:text-gray-100 sm:py-1.5"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
});
