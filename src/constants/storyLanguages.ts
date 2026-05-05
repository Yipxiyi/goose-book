import type {
  StoryLanguageCode,
  StoryLanguagePreference,
  UILanguage,
} from "@/types";

export interface StoryLanguageOption {
  value: StoryLanguagePreference;
  labels: Record<UILanguage, string>;
}

export const STORY_LANGUAGE_OPTIONS: StoryLanguageOption[] = [
  {
    value: "follow-ui",
    labels: {
      zh: "跟随界面语言",
      en: "Follow UI language",
    },
  },
  {
    value: "zh-CN",
    labels: {
      zh: "简体中文",
      en: "Simplified Chinese",
    },
  },
  {
    value: "zh-TW",
    labels: {
      zh: "繁体中文",
      en: "Traditional Chinese",
    },
  },
  {
    value: "en",
    labels: {
      zh: "English",
      en: "English",
    },
  },
  {
    value: "ja",
    labels: {
      zh: "日本語",
      en: "Japanese",
    },
  },
  {
    value: "ko",
    labels: {
      zh: "한국어",
      en: "Korean",
    },
  },
  {
    value: "es",
    labels: {
      zh: "Español",
      en: "Spanish",
    },
  },
  {
    value: "fr",
    labels: {
      zh: "Français",
      en: "French",
    },
  },
  {
    value: "de",
    labels: {
      zh: "Deutsch",
      en: "German",
    },
  },
  {
    value: "it",
    labels: {
      zh: "Italiano",
      en: "Italian",
    },
  },
  {
    value: "pt",
    labels: {
      zh: "Português",
      en: "Portuguese",
    },
  },
  {
    value: "id",
    labels: {
      zh: "Bahasa Indonesia",
      en: "Indonesian",
    },
  },
  {
    value: "th",
    labels: {
      zh: "ภาษาไทย",
      en: "Thai",
    },
  },
  {
    value: "vi",
    labels: {
      zh: "Tiếng Việt",
      en: "Vietnamese",
    },
  },
  {
    value: "ar",
    labels: {
      zh: "العربية",
      en: "Arabic",
    },
  },
  {
    value: "ru",
    labels: {
      zh: "Русский",
      en: "Russian",
    },
  },
];

export function resolveStoryLanguage(
  preference: StoryLanguagePreference,
  uiLanguage: UILanguage
): StoryLanguageCode {
  if (preference === "follow-ui") {
    return uiLanguage === "zh" ? "zh-CN" : "en";
  }

  return preference;
}

export function getStoryLanguageLabel(
  value: StoryLanguagePreference,
  uiLanguage: UILanguage
): string {
  return (
    STORY_LANGUAGE_OPTIONS.find((option) => option.value === value)?.labels[
      uiLanguage
    ] ?? value
  );
}
