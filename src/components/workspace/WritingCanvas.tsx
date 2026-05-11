import type { BookChapterDraft, BookChapterDraftStatus } from "@/types";

interface WritingCanvasProps {
  chapter: BookChapterDraft | null;
  lang: "zh" | "en";
  onChange: (chapter: BookChapterDraft) => void;
}

export function WritingCanvas({ chapter, lang, onChange }: WritingCanvasProps) {
  if (!chapter) {
    return (
      <section className="rounded-[1.5rem] border border-dashed border-[#E8DED8] bg-white p-8 text-center font-sans text-sm text-[#7D746D] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
        {lang === "zh" ? "选择或创建一个章节。" : "Select or create a chapter."}
      </section>
    );
  }

  return (
    <section className="min-w-0 rounded-[1.5rem] border border-[#E8DED8] bg-white p-5 shadow-[0_16px_42px_rgba(47,43,40,0.07)] dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
            {lang === "zh" ? "写作画布" : "Writing Canvas"}
          </div>
          <input
            value={chapter.title}
            onChange={(event) =>
              onChange({
                ...chapter,
                title: event.target.value,
                updatedAt: new Date().toISOString(),
              })
            }
            className="mt-2 w-full bg-transparent font-sans text-3xl font-black leading-tight text-[#2F2B28] outline-none dark:text-gray-100"
          />
        </div>
        <label className="w-fit">
          <span className="sr-only">
            {lang === "zh" ? "章节状态" : "Chapter status"}
          </span>
          <select
            value={chapter.status}
            onChange={(event) =>
              onChange({
                ...chapter,
                status: event.target.value as BookChapterDraftStatus,
                updatedAt: new Date().toISOString(),
              })
            }
            className="rounded-full border border-[#FBB929]/50 bg-[#FFF5D6] px-3 py-1 font-sans text-xs font-black uppercase tracking-[0.08em] text-[#8A5B00] outline-none"
          >
            <option value="outline">{lang === "zh" ? "大纲" : "Outline"}</option>
            <option value="draft">{lang === "zh" ? "草稿" : "Draft"}</option>
            <option value="revising">{lang === "zh" ? "重写中" : "Revising"}</option>
            <option value="complete">{lang === "zh" ? "完成" : "Complete"}</option>
          </select>
        </label>
      </div>

      <label className="mb-4 block">
        <span className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
          {lang === "zh" ? "章节目标" : "Chapter Goal"}
        </span>
        <textarea
          value={chapter.summary}
          onChange={(event) =>
            onChange({
              ...chapter,
              summary: event.target.value,
              updatedAt: new Date().toISOString(),
            })
          }
          className="mt-2 h-24 w-full resize-none rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm leading-6 text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        />
      </label>

      <textarea
        value={chapter.content}
        onChange={(event) =>
          onChange({
            ...chapter,
            content: event.target.value,
            status: event.target.value.trim() ? "draft" : "outline",
            stage: event.target.value.trim() ? "draft-writing" : "chapter-outline",
            updatedAt: new Date().toISOString(),
          })
        }
        placeholder={
          lang === "zh"
            ? "在这里写正文。AI 可以协助，但这块画布属于作者。"
            : "Write the manuscript here. AI can assist, but this canvas belongs to the author."
        }
        className="min-h-[34rem] w-full resize-y rounded-[1.25rem] border border-[#E8DED8] bg-[#FEFCF9] px-5 py-4 font-serif text-base leading-8 text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
      />
    </section>
  );
}
