"use client";

import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { DeviceMobile, Monitor, TextAa } from "@phosphor-icons/react";
import { StreamingMarkdownRenderer } from "@/components/reader/StreamingMarkdownRenderer";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import type {
  BookChapterDraft,
  BookProject,
  ReaderSettings,
  UserPreferences,
} from "@/types";

interface WorkspaceReaderPreviewProps {
  project: BookProject;
  activeChapter: BookChapterDraft | null;
  lang: "zh" | "en";
}

type PreviewMode = "desktop" | "mobile";

const READER_SERIF_FONT_STACK = [
  "Iowan Old Style",
  "Noto Serif",
  "Noto Serif CJK SC",
  "Noto Serif CJK TC",
  "Noto Serif CJK JP",
  "Noto Serif CJK KR",
  "Songti SC",
  "STSong",
  "SimSun",
  "PMingLiU",
  "Hiragino Mincho ProN",
  "Yu Mincho",
  "Batang",
  "Georgia",
  "Times New Roman",
  "ui-serif",
  "serif",
]
  .map((font) => (font.includes(" ") ? `"${font}"` : font))
  .join(", ");

const READER_SANS_FONT_STACK = [
  "PingFang SC",
  "Hiragino Sans GB",
  "Noto Sans CJK SC",
  "Noto Sans CJK TC",
  "Noto Sans CJK JP",
  "Noto Sans CJK KR",
  "ui-sans-serif",
  "system-ui",
  "sans-serif",
]
  .map((font) => (font.includes(" ") ? `"${font}"` : font))
  .join(", ");

export function WorkspaceReaderPreview({
  project,
  activeChapter,
  lang,
}: WorkspaceReaderPreviewProps) {
  const [mode, setMode] = useState<PreviewMode>("desktop");
  const preferences = usePreferencesStore((state) => state.preferences);
  const readerSettings = preferences.readerSettings;
  const previewMarkdown = useMemo(
    () => buildPreviewMarkdown(project, activeChapter, lang),
    [project, activeChapter, lang]
  );
  const readingStyle = getReaderStyle(preferences);
  const frameClass =
    mode === "mobile"
      ? "mx-auto max-w-[23rem] rounded-[2rem] border-[10px] border-[#2F2B28] bg-[#FEFCF9] p-5 shadow-[0_24px_54px_rgba(47,43,40,0.18)] dark:border-gray-700 dark:bg-gray-950"
      : "rounded-[1.75rem] border border-[#E8DED8] bg-[#FEFCF9] p-8 shadow-[0_18px_42px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-950";

  return (
    <section className="mt-6 rounded-[2rem] border border-[#E8DED8] bg-white p-5 shadow-[0_18px_48px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
            {lang === "zh" ? "Reader Preview" : "Reader Preview"}
          </div>
          <h2 className="mt-1 font-sans text-2xl font-black text-[#2F2B28] dark:text-gray-100">
            {lang === "zh" ? "沉浸阅读预览" : "Immersive reading preview"}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ModeButton
            active={mode === "desktop"}
            label={lang === "zh" ? "桌面预览" : "Desktop preview"}
            onClick={() => setMode("desktop")}
          >
            <Monitor size={16} weight="bold" />
          </ModeButton>
          <ModeButton
            active={mode === "mobile"}
            label={lang === "zh" ? "手机预览" : "Mobile preview"}
            onClick={() => setMode("mobile")}
          >
            <DeviceMobile size={16} weight="bold" />
          </ModeButton>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="rounded-[1.5rem] border border-[#E8DED8] bg-[#F6F1EE] p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-2 font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
            <TextAa size={17} weight="bold" />
            {lang === "zh" ? "排版同步" : "Typography sync"}
          </div>
          <dl className="mt-4 space-y-3 font-sans text-xs text-[#7D746D] dark:text-gray-300">
            <PreviewStat
              label={lang === "zh" ? "字体" : "Font"}
              value={getReaderFontLabel(readerSettings)}
            />
            <PreviewStat
              label={lang === "zh" ? "字号" : "Font size"}
              value={`${preferences.fontSize}px`}
            />
            <PreviewStat
              label={lang === "zh" ? "行高" : "Line height"}
              value={String(readerSettings.lineHeight)}
            />
            <PreviewStat
              label={lang === "zh" ? "字距" : "Spacing"}
              value={readerSettings.letterSpacing}
            />
            <PreviewStat
              label={lang === "zh" ? "对齐" : "Align"}
              value={readerSettings.textAlign}
            />
          </dl>
        </div>

        <div className={frameClass}>
          <div className="mb-6 border-b border-[#E8DED8] pb-4 dark:border-gray-800">
            <p className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#7D746D]">
              {activeChapter
                ? `${activeChapter.order}. ${activeChapter.title}`
                : lang === "zh"
                ? "当前图书"
                : "Current book"}
            </p>
            <h3 className="mt-2 font-serif text-3xl font-bold leading-tight text-[#2F2B28] dark:text-gray-100">
              {project.title}
            </h3>
          </div>
          <StreamingMarkdownRenderer
            markdown={previewMarkdown}
            className="prose prose-stone max-w-none dark:prose-invert prose-headings:font-serif prose-p:my-5 prose-p:leading-[inherit] prose-li:leading-[inherit]"
            streaming={false}
            style={readingStyle}
          />
        </div>
      </div>
    </section>
  );
}

function buildPreviewMarkdown(
  project: BookProject,
  activeChapter: BookChapterDraft | null,
  lang: "zh" | "en"
) {
  const chapter = activeChapter ?? project.chapters[0];
  if (!chapter) {
    return lang === "zh" ? "还没有可预览的章节。" : "No chapter to preview yet.";
  }

  const body = chapter.content || chapter.summary;
  if (body.trim()) {
    return body;
  }

  return lang === "zh"
    ? "这一章还没有正文。写下一段文字后，预览会同步呈现阅读器排版。"
    : "This chapter has no prose yet. Once you draft a passage, the preview will mirror reader typography.";
}

function getReaderStyle(preferences: UserPreferences): CSSProperties {
  const settings = preferences.readerSettings;
  return {
    fontSize: `${preferences.fontSize}px`,
    fontFamily: getReaderFontFamily(settings),
    lineHeight: settings.lineHeight,
    letterSpacing: settings.letterSpacing,
    textAlign: settings.textAlign,
  };
}

function getReaderFontFamily(settings: ReaderSettings) {
  if (settings.font === "system-sans") {
    return READER_SANS_FONT_STACK;
  }
  if (settings.font === "noto-serif-sc") {
    return '"Noto Serif SC", "Noto Serif CJK SC", "Songti SC", "STSong", "SimSun", Georgia, ui-serif, serif';
  }
  if (settings.font === "lxgw-wenkai") {
    return '"LXGW WenKai", "PingFang SC", serif';
  }
  if (settings.font === "custom" && settings.customFontFamily?.trim()) {
    return settings.customFontFamily;
  }
  return READER_SERIF_FONT_STACK;
}

function getReaderFontLabel(settings: ReaderSettings) {
  if (settings.font === "custom" && settings.customFontFamily?.trim()) {
    return settings.customFontFamily;
  }
  return settings.font;
}

function ModeButton({
  active,
  label,
  children,
  onClick,
}: {
  active: boolean;
  label: string;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
        active
          ? "border-[#FBB929] bg-[#FBB929] text-[#2F2B28]"
          : "border-[#E8DED8] bg-[#F6F1EE] text-[#7D746D] hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
      }`}
    >
      {children}
    </button>
  );
}

function PreviewStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-black uppercase tracking-[0.08em]">{label}</dt>
      <dd className="mt-1 break-words text-[#2F2B28] dark:text-gray-100">{value}</dd>
    </div>
  );
}
