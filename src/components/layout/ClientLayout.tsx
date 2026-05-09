"use client";

import { useEffect } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Navigation } from "./Navigation";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isLoaded, loadPreferences, preferences, setTheme, t } =
    usePreferencesStore();

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  // Update html lang attribute when language changes
  useEffect(() => {
    if (isLoaded) {
      document.documentElement.lang = preferences.uiLanguage;
      document.title = t("app.title");
    }
  }, [isLoaded, preferences.uiLanguage, t]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      preferences.theme !== "system"
    ) {
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => setTheme("system");
    mediaQuery.addEventListener("change", handleChange);

    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [preferences.theme, setTheme]);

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
      <main className="flex-1">
        <ErrorBoundary>
          <div key={pathname} className="page-transition">
            {children}
          </div>
        </ErrorBoundary>
      </main>
    </div>
  );
}
