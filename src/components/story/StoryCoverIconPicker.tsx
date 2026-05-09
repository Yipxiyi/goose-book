"use client";

import {
  STORY_COVER_ICON_COMPONENTS,
  STORY_COVER_ICON_LABELS,
  STORY_COVER_ICONS,
} from "./StoryCover";
import type { Language, StoryCoverIcon } from "@/types";

interface StoryCoverIconPickerProps {
  value: StoryCoverIcon;
  onChange: (icon: StoryCoverIcon) => void;
  lang: Language;
}

export function StoryCoverIconPicker({
  value,
  onChange,
  lang,
}: StoryCoverIconPickerProps) {
  return (
    <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
      {STORY_COVER_ICONS.map((icon) => {
        const Icon = STORY_COVER_ICON_COMPONENTS[icon];
        const label = STORY_COVER_ICON_LABELS[icon][lang];
        const isSelected = value === icon;

        return (
          <button
            key={icon}
            type="button"
            onClick={() => onChange(icon)}
            title={label}
            aria-label={label}
            className={`flex aspect-square items-center justify-center rounded-2xl border transition-all ${
              isSelected
                ? "border-[#FBB929] bg-[#FFF5D6] text-[#2F2B28] shadow-[0_10px_22px_rgba(232,155,0,0.16)] dark:bg-goose-900/30 dark:text-goose-100"
                : "border-[#E8DED8] bg-white text-[#7D746D] hover:-translate-y-0.5 hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:text-gray-100"
            }`}
          >
            <Icon size={24} weight={isSelected ? "duotone" : "bold"} />
          </button>
        );
      })}
    </div>
  );
}
