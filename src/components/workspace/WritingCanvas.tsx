import type {
  BookChapterDraft,
  BookChapterDraftStatus,
  WritingPipelineStage,
} from "@/types";

interface WritingCanvasProps {
  chapter: BookChapterDraft | null;
  lang: "zh" | "en";
  isGenerating?: boolean;
  onChange: (chapter: BookChapterDraft) => void;
  onGenerate?: () => void;
}

const STATUS_TO_STAGE: Record<BookChapterDraftStatus, WritingPipelineStage> = {
  outline: "chapter-outline",
  draft: "draft-writing",
  revising: "rewrite-pass",
  complete: "continuity-pass",
};

export function WritingCanvas({
  chapter,
  lang,
  isGenerating = false,
  onChange,
  onGenerate,
}: WritingCanvasProps) {
  if (!chapter) {
    return (
      <section className="rounded-[1.5rem] border border-dashed border-[#E8DED8] bg-white p-8 text-center font-sans text-sm text-[#7D746D] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
        {lang === "zh" ? "选择或创建一个章节。" : "Select or create a chapter."}
      </section>
    );
  }

  return (
    <section className="min-w-0 rounded-[1.5rem] border border-[#E8DED8] bg-white p-5 shadow-[0_16px_42px_rgba(47,43,40,0.07)] dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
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
          <p className="mt-2 max-w-2xl font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
            {lang === "zh"
              ? "先写章节目标，再点击 AI 生成本章。生成结果会进入正文区，之后仍可手动改写。"
              : "Write the chapter goal first, then draft this chapter with AI. The result lands in the manuscript area and remains editable."}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 sm:ml-auto">
          {onGenerate && (
            <button
              type="button"
              onClick={onGenerate}
              disabled={isGenerating}
              className="inline-flex items-center justify-center rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] shadow-[0_12px_24px_rgba(232,155,0,0.2)] transition-colors hover:bg-[#E89B00] disabled:cursor-wait disabled:opacity-65"
            >
              {isGenerating
                ? lang === "zh"
                  ? "生成中"
                  : "Drafting"
                : lang === "zh"
                ? "AI 生成本章"
                : "Draft with AI"}
            </button>
          )}
          <label className="w-fit">
            <span className="sr-only">
              {lang === "zh" ? "章节状态" : "Chapter status"}
            </span>
            <select
              value={chapter.status}
              onChange={(event) => {
                const status = event.target.value as BookChapterDraftStatus;
                onChange({
                  ...chapter,
                  status,
                  stage: STATUS_TO_STAGE[status],
                  updatedAt: new Date().toISOString(),
                });
              }}
              className="gb-select rounded-full border-[#FBB929]/50 bg-[#FFF5D6] py-2 pl-3 pr-10 text-xs uppercase tracking-[0.08em] text-[#8A5B00]"
            >
              <option value="outline">{lang === "zh" ? "大纲" : "Outline"}</option>
              <option value="draft">{lang === "zh" ? "草稿" : "Draft"}</option>
              <option value="revising">{lang === "zh" ? "重写中" : "Revising"}</option>
              <option value="complete">{lang === "zh" ? "完成" : "Complete"}</option>
            </select>
          </label>
        </div>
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
          placeholder={
            lang === "zh"
              ? "写下这一章要完成什么：要回答的问题、读者应该获得的感受、必须出现的情节或知识点。"
              : "Write what this chapter should accomplish: the question it answers, the feeling it creates, and the scene or knowledge points it must include."
          }
          className="mt-2 h-32 w-full resize-y rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm leading-6 text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        />
        {!chapter.summary.trim() && (
          <div className="mt-2 rounded-2xl border border-[#E8DED8] bg-[#FBF8F4] px-4 py-3 font-sans text-xs leading-5 text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
            {lang === "zh"
              ? "可以先写一句：这一章要让读者明白什么？AI 会把它当作生成本章的方向。"
              : "Start with one sentence: what should the reader understand after this chapter? AI will use it as the drafting direction."}
          </div>
        )}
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
