"use client";

import type { ReaderSettings } from "@/types";

interface ReaderToolbarProps {
  settings: ReaderSettings;
  onChange: (settings: Partial<ReaderSettings>) => void;
  onAddBookmark?: () => void;
}

export function ReaderToolbar({
  settings,
  onChange,
  onAddBookmark,
}: ReaderToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-gray-200 bg-white p-2 font-sans text-sm shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <select
        value={settings.font}
        onChange={(event) =>
          onChange({ font: event.target.value as ReaderSettings["font"] })
        }
        className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
      >
        <option value="system-serif">Serif</option>
        <option value="system-sans">Sans</option>
        <option value="noto-serif-sc">Noto Serif SC</option>
        <option value="lxgw-wenkai">LXGW WenKai</option>
        <option value="custom">Custom</option>
      </select>
      {settings.font === "custom" && (
        <input
          value={settings.customFontFamily ?? ""}
          onChange={(event) => onChange({ customFontFamily: event.target.value })}
          placeholder="font-family"
          className="w-36 rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
        />
      )}
      <select
        value={settings.lineHeight}
        onChange={(event) =>
          onChange({
            lineHeight: Number(event.target.value) as ReaderSettings["lineHeight"],
          })
        }
        className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
      >
        <option value={1.4}>1.4</option>
        <option value={1.6}>1.6</option>
        <option value={1.8}>1.8</option>
        <option value={2}>2.0</option>
      </select>
      <select
        value={settings.letterSpacing}
        onChange={(event) =>
          onChange({
            letterSpacing: event.target.value as ReaderSettings["letterSpacing"],
          })
        }
        className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
      >
        <option value="normal">Tracking</option>
        <option value="0.02em">0.02em</option>
        <option value="0.04em">0.04em</option>
        <option value="0.06em">0.06em</option>
      </select>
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
