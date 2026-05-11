import { Plus } from "@phosphor-icons/react";
import type { BookChapterDraft } from "@/types";

interface ChapterListPanelProps {
  chapters: BookChapterDraft[];
  activeChapterId?: string;
  lang: "zh" | "en";
  onSelect: (chapterId: string) => void;
  onAddChapter: () => void;
}

export function ChapterListPanel({
  chapters,
  activeChapterId,
  lang,
  onSelect,
  onAddChapter,
}: ChapterListPanelProps) {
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
        {chapters.map((chapter) => {
          const active = chapter.id === activeChapterId;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => onSelect(chapter.id)}
              className={`w-full rounded-2xl border p-3 text-left transition-colors ${
                active
                  ? "border-[#FBB929] bg-[#FFF5D6]"
                  : "border-[#E8DED8] bg-[#F6F1EE] hover:border-[#FBB929]/70 dark:border-gray-700 dark:bg-gray-800"
              }`}
            >
              <div className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                {chapter.order}. {chapter.title}
              </div>
              <div className="mt-1 flex flex-wrap gap-2 font-sans text-[0.7rem] font-bold uppercase tracking-[0.08em] text-[#7D746D] dark:text-gray-400">
                <span>{chapter.status}</span>
                <span>{chapter.stage}</span>
              </div>
              {chapter.summary && (
                <p className="mt-2 line-clamp-2 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                  {chapter.summary}
                </p>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
