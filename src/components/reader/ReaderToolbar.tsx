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
    <div className="grid gap-3 rounded-2xl border border-gray-200 bg-white p-3 font-sans text-sm shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:grid-cols-2">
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
        <option value="normal">字距 · Standard</option>
        <option value="0.02em">字距 · Loose</option>
        <option value="0.04em">字距 · Airy</option>
        <option value="0.06em">字距 · Wide</option>
      </select>
      <select
        value={settings.textAlign}
        onChange={(event) =>
          onChange({
            textAlign: event.target.value as ReaderSettings["textAlign"],
          })
        }
        className="rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
      >
        <option value="left">左对齐 · Left</option>
        <option value="center">居中 · Center</option>
        <option value="right">右对齐 · Right</option>
        <option value="justify">等宽对齐 · Justify</option>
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
