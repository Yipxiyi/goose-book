import { ArrowDown, ArrowUp, Copy, Plus, Trash } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import {
  WRITING_PIPELINE_STAGES,
  countWorkspaceReadableUnits,
} from "@/lib/services/writingPipeline";
import type { BookChapterDraft } from "@/types";

interface ChapterListPanelProps {
  chapters: BookChapterDraft[];
  activeChapterId?: string;
  lang: "zh" | "en";
  onSelect: (chapterId: string) => void;
  onAddChapter: () => void;
  onDuplicateChapter: (chapterId: string) => void;
  onMoveChapter: (chapterId: string, direction: "up" | "down") => void;
  onDeleteChapter: (chapterId: string) => void;
}

const CHAPTER_STATUS_LABELS: Record<
  BookChapterDraft["status"],
  { zh: string; en: string }
> = {
  outline: { zh: "大纲", en: "Outline" },
  draft: { zh: "草稿", en: "Draft" },
  revising: { zh: "重写中", en: "Revising" },
  complete: { zh: "完成", en: "Complete" },
};

export function ChapterListPanel({
  chapters,
  activeChapterId,
  lang,
  onSelect,
  onAddChapter,
  onDuplicateChapter,
  onMoveChapter,
  onDeleteChapter,
}: ChapterListPanelProps) {
  const orderedChapters = [...chapters].sort((left, right) => left.order - right.order);

  return (
    <aside className="rounded-[1.5rem] border border-[#E8DED8] bg-white p-4 shadow-[0_14px_32px_rgba(47,43,40,0.06)] dark:border-gray-800 dark:bg-gray-900 lg:sticky lg:top-24 lg:self-start">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
            {lang === "zh" ? "章节" : "Chapters"}
          </div>
          <h2 className="mt-1 font-sans text-xl font-black text-[#2F2B28] dark:text-gray-100">
            {lang === "zh" ? "图书结构" : "Book Structure"}
          </h2>
        </div>
        <button
          type="button"
          onClick={onAddChapter}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DED8] bg-[#F6F1EE] text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          aria-label={lang === "zh" ? "新增章节" : "Add chapter"}
          title={lang === "zh" ? "新增章节" : "Add chapter"}
        >
          <Plus size={18} weight="bold" />
        </button>
      </div>
      <div className="space-y-2">
        {orderedChapters.map((chapter, index) => {
          const active = chapter.id === activeChapterId;
          const stageLabel =
            WRITING_PIPELINE_STAGES.find((stage) => stage.id === chapter.stage)
              ?.label[lang] ?? chapter.stage;
          const readableUnits = countWorkspaceReadableUnits(
            [chapter.title, chapter.summary, chapter.content].filter(Boolean).join("\n")
          );
          const readMinutes = Math.max(
            1,
            Math.ceil(readableUnits / (lang === "zh" ? 450 : 220))
          );
          return (
            <div
              key={chapter.id}
              className={`w-full rounded-2xl border p-3 text-left transition-colors ${
                active
                  ? "border-[#FBB929] bg-[#FFF5D6]"
                  : "border-[#E8DED8] bg-[#F6F1EE] hover:border-[#FBB929]/70 dark:border-gray-700 dark:bg-gray-800"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(chapter.id)}
                className="block w-full text-left"
              >
                <div className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                  {chapter.order}. {chapter.title}
                </div>
                <div className="mt-1 flex flex-wrap gap-2 font-sans text-[0.7rem] font-bold text-[#7D746D] dark:text-gray-400">
                  <span>{CHAPTER_STATUS_LABELS[chapter.status][lang]}</span>
                  <span>{stageLabel}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 font-sans text-[0.7rem] font-bold text-[#7D746D] dark:text-gray-400">
                  <span>
                    {lang === "zh"
                      ? `${readableUnits} 字`
                      : `${readableUnits} words`}
                  </span>
                  <span>
                    {lang === "zh"
                      ? `约 ${readMinutes} 分钟`
                      : `~${readMinutes} min read`}
                  </span>
                </div>
                {chapter.summary && (
                  <p className="mt-2 line-clamp-2 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                    {chapter.summary}
                  </p>
                )}
              </button>
              <div className="mt-3 flex items-center gap-1">
                <IconButton
                  label={lang === "zh" ? "上移章节" : "Move chapter up"}
                  disabled={index === 0}
                  onClick={() => onMoveChapter(chapter.id, "up")}
                >
                  <ArrowUp size={14} weight="bold" />
                </IconButton>
                <IconButton
                  label={lang === "zh" ? "下移章节" : "Move chapter down"}
                  disabled={index === orderedChapters.length - 1}
                  onClick={() => onMoveChapter(chapter.id, "down")}
                >
                  <ArrowDown size={14} weight="bold" />
                </IconButton>
                <IconButton
                  label={lang === "zh" ? "复制章节" : "Duplicate chapter"}
                  onClick={() => onDuplicateChapter(chapter.id)}
                >
                  <Copy size={14} weight="bold" />
                </IconButton>
                <IconButton
                  label={lang === "zh" ? "删除章节" : "Delete chapter"}
                  disabled={orderedChapters.length <= 1}
                  danger
                  onClick={() => onDeleteChapter(chapter.id)}
                >
                  <Trash size={14} weight="bold" />
                </IconButton>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

function IconButton({
  children,
  label,
  disabled,
  danger,
  onClick,
}: {
  children: ReactNode;
  label: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
        danger
          ? "border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
          : "border-[#E8DED8] text-[#7D746D] hover:border-[#FBB929] hover:bg-white hover:text-[#2F2B28] dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
      }`}
    >
      {children}
    </button>
  );
}
