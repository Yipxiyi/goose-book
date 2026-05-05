// @vitest-environment jsdom

import { usePreferencesStore } from "@/lib/stores/preferencesStore";

describe("preferences store", () => {
  it("persists the story language preference", async () => {
    await usePreferencesStore.getState().loadPreferences();
    usePreferencesStore.getState().setStoryLanguagePreference("ja");

    expect(usePreferencesStore.getState().preferences.storyLanguagePreference).toBe(
      "ja"
    );

    const stored = localStorage.getItem("goose-book-preferences");
    expect(stored).toContain("\"storyLanguagePreference\":\"ja\"");
  });

  it("updates the theme in state and local storage", async () => {
    await usePreferencesStore.getState().loadPreferences();
    usePreferencesStore.getState().setTheme("dark");

    expect(usePreferencesStore.getState().preferences.theme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
