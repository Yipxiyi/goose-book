"use client";

import { NARRATIVE_STYLES } from "@/constants";
import {
  BookOpen,
  ChatCircleText,
  Detective,
  Flask,
  Hourglass,
  MagicWand,
  Notebook,
  PenNib,
  Sparkle,
} from "@phosphor-icons/react";
import type {
  Language,
  NarrativeStyle,
  NarrativeStylePreset,
  SystemNarrativeStyle,
} from "@/types";
import type { Icon } from "@phosphor-icons/react";

interface Props {
  value?: NarrativeStyle;
  onChange: (style?: NarrativeStyle) => void;
  lang: Language;
  presets?: NarrativeStylePreset[];
  showAuto?: boolean;
}

const STYLE_ICONS: Record<SystemNarrativeStyle, Icon> = {
  story: BookOpen,
  detective: Detective,
  timeTravel: Hourglass,
  conversation: ChatCircleText,
  experiment: Flask,
  poetic: PenNib,
  dictionary: Notebook,
  casual: MagicWand,
};

export function NarrativeStyleSelector({
  value,
  onChange,
  lang,
  presets = [],
  showAuto = true,
}: Props) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {showAuto && (
        <button
          onClick={() => onChange(undefined)}
          className={`p-3 rounded-xl text-left transition-all ${
            !value
              ? "bg-goose-500 text-white shadow-sm"
              : "bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:border-goose-300 dark:hover:border-goose-600"
          }`}
        >
          <Sparkle className="mb-1" size={22} weight="fill" />
          <div
            className={`text-sm font-sans font-medium ${
              !value ? "text-white" : "text-gray-800 dark:text-gray-100"
            }`}
          >
            {lang === "zh" ? "自动" : "Auto"}
          </div>
          <div
            className={`text-xs font-sans mt-0.5 line-clamp-2 ${
              !value ? "text-white/80" : "text-gray-500 dark:text-gray-400"
            }`}
          >
            {lang === "zh"
              ? "由AI自动判断哪一种叙事风格更适配当前的话题。"
              : "AI chooses the narrative style that best fits the current topic."}
          </div>
        </button>
      )}
      {NARRATIVE_STYLES.map((style) => {
        const isSelected = value === style.id;
        const Icon = STYLE_ICONS[style.id];
        return (
          <button
            key={style.id}
            onClick={() => onChange(style.id)}
            className={`p-3 rounded-xl text-left transition-all ${
              isSelected
                ? "bg-goose-500 text-white shadow-sm"
                : "bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:border-goose-300 dark:hover:border-goose-600"
            }`}
          >
            <Icon className="mb-1" size={22} weight={isSelected ? "fill" : "bold"} />
            <div
              className={`text-sm font-sans font-medium ${
                isSelected ? "text-white" : "text-gray-800 dark:text-gray-100"
              }`}
            >
              {style.name[lang]}
            </div>
            <div
              className={`text-xs font-sans mt-0.5 line-clamp-2 ${
                isSelected
                  ? "text-white/80"
                  : "text-gray-500 dark:text-gray-400"
              }`}
            >
              {style.description[lang]}
            </div>
          </button>
        );
      })}
      {presets.map((preset) => {
        const isSelected = value === preset.id;
        return (
          <button
            key={preset.id}
            onClick={() => onChange(preset.id)}
            className={`p-3 rounded-xl text-left transition-all ${
              isSelected
                ? "bg-goose-500 text-white shadow-sm"
                : "bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:border-goose-300 dark:hover:border-goose-600"
            }`}
          >
            <PenNib className="mb-1" size={22} weight={isSelected ? "fill" : "bold"} />
            <div
              className={`text-sm font-sans font-medium ${
                isSelected ? "text-white" : "text-gray-800 dark:text-gray-100"
              }`}
            >
              {preset.name}
            </div>
            <div
              className={`text-xs font-sans mt-0.5 line-clamp-2 ${
                isSelected
                  ? "text-white/80"
                  : "text-gray-500 dark:text-gray-400"
              }`}
            >
              {preset.description}
            </div>
          </button>
        );
      })}
    </div>
  );
}
