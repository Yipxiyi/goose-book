"use client";

import { useEffect } from "react";
import { Navigation } from "./Navigation";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const { loadPreferences, loadLLMConfig, isLoaded, preferences } =
    usePreferencesStore();

  useEffect(() => {
    loadPreferences();
    loadLLMConfig();
  }, [loadPreferences, loadLLMConfig]);

  // Update html lang attribute when language changes
  useEffect(() => {
    if (isLoaded) {
      document.documentElement.lang = preferences.uiLanguage;
    }
  }, [isLoaded, preferences.uiLanguage]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-warm-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="text-4xl mb-4">🪿</div>
          <div className="text-gray-500 dark:text-gray-400 font-sans">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1">
        <ErrorBoundary>{children}</ErrorBoundary>
      </main>
    </div>
  );
}
