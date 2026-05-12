"use client";

import type { ChangeEventHandler, ReactNode } from "react";
import type { ReaderSettings } from "@/types";

interface ReaderToolbarProps {
  lang: "zh" | "en";
  settings: ReaderSettings;
  onChange: (settings: Partial<ReaderSettings>) => void;
  onAddBookmark?: () => void;
}

export function ReaderToolbar({
  lang,
  settings,
  onChange,
  onAddBookmark,
}: ReaderToolbarProps) {
  const lineHeightOptions = [
    { value: "1.4", label: lang === "zh" ? "紧凑" : "Compact" },
    { value: "1.6", label: lang === "zh" ? "标准" : "Standard" },
    { value: "1.8", label: lang === "zh" ? "舒展" : "Comfortable" },
    { value: "2", label: lang === "zh" ? "宽松" : "Relaxed" },
  ];

  return (
    <div className="grid gap-3 rounded-2xl border border-[#E8DED8] bg-[#FBF8F4] p-3 font-sans text-sm shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:grid-cols-2">
      <ReaderSelect
        ariaLabel={lang === "zh" ? "正文字体" : "Reading font"}
        value={settings.font}
        onChange={(event) =>
          onChange({ font: event.target.value as ReaderSettings["font"] })
        }
      >
        <option value="noto-serif">Noto Serif</option>
        <option value="noto-sans">Noto Sans</option>
        <option value="custom">{lang === "zh" ? "自定义字体" : "Custom"}</option>
      </ReaderSelect>
      {settings.font === "custom" && (
        <input
          value={settings.customFontFamily ?? ""}
          onChange={(event) => onChange({ customFontFamily: event.target.value })}
          placeholder="font-family"
          className="gb-input rounded-xl py-2"
        />
      )}
      <ReaderSelect
        ariaLabel={lang === "zh" ? "行距" : "Line height"}
        value={settings.lineHeight}
        onChange={(event) =>
          onChange({
            lineHeight: Number(event.target.value) as ReaderSettings["lineHeight"],
          })
        }
      >
        {lineHeightOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </ReaderSelect>
      <ReaderSelect
        ariaLabel={lang === "zh" ? "字距" : "Letter spacing"}
        value={settings.letterSpacing}
        onChange={(event) =>
          onChange({
            letterSpacing: event.target.value as ReaderSettings["letterSpacing"],
          })
        }
      >
        <option value="normal">{lang === "zh" ? "标准" : "Standard"}</option>
        <option value="0.02em">{lang === "zh" ? "稍松" : "Loose"}</option>
        <option value="0.04em">{lang === "zh" ? "舒展" : "Airy"}</option>
        <option value="0.06em">{lang === "zh" ? "很宽" : "Wide"}</option>
      </ReaderSelect>
      <ReaderSelect
        ariaLabel={lang === "zh" ? "对齐方式" : "Text align"}
        value={settings.textAlign}
        onChange={(event) =>
          onChange({
            textAlign: event.target.value as ReaderSettings["textAlign"],
          })
        }
      >
        <option value="left">{lang === "zh" ? "左对齐" : "Left"}</option>
        <option value="center">{lang === "zh" ? "居中对齐" : "Center"}</option>
        <option value="right">{lang === "zh" ? "右对齐" : "Right"}</option>
        <option value="justify">{lang === "zh" ? "等宽对齐" : "Justify"}</option>
      </ReaderSelect>
      {onAddBookmark && (
        <button
          type="button"
          onClick={onAddBookmark}
          className="rounded-xl bg-[#FBB929] px-3 py-2 font-semibold text-[#2F2B28] transition-colors hover:bg-[#E89B00]"
        >
          Bookmark
        </button>
      )}
    </div>
  );
}

function ReaderSelect({
  ariaLabel,
  children,
  onChange,
  value,
}: {
  ariaLabel: string;
  children: ReactNode;
  onChange: ChangeEventHandler<HTMLSelectElement>;
  value: string | number;
}) {
  return (
    <span className="relative block">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={onChange}
        className="gb-input w-full appearance-none rounded-xl py-2 pl-4 pr-12"
      >
        {children}
      </select>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-5 top-1/2 h-2 w-2 -translate-y-2/3 rotate-45 border-b-2 border-r-2 border-[#7D746D] dark:border-gray-400"
      />
    </span>
  );
}
