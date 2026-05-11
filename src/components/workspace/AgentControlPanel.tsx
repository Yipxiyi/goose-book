import {
  WRITING_GENRES,
  WRITING_PIPELINE_STAGES,
} from "@/lib/services/writingPipeline";
import type {
  BookProject,
  StoryBible,
  WorkspaceGenerationSettings,
  WriterMemory,
  WritingGenre,
} from "@/types";

interface AgentControlPanelProps {
  project: BookProject;
  lang: "zh" | "en";
  onSettingsChange: (settings: WorkspaceGenerationSettings) => void;
  onBibleChange: (storyBible: StoryBible) => void;
  onWriterMemoryChange: (writerMemory: WriterMemory) => void;
}

export function AgentControlPanel({
  project,
  lang,
  onSettingsChange,
  onBibleChange,
  onWriterMemoryChange,
}: AgentControlPanelProps) {
  return (
    <aside className="space-y-4 rounded-[1.5rem] border border-[#E8DED8] bg-white p-4 shadow-[0_14px_32px_rgba(47,43,40,0.06)] dark:border-gray-800 dark:bg-gray-900 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
      <div>
        <div className="font-sans text-xs font-black uppercase tracking-[0.14em] text-[#E89B00]">
          {lang === "zh" ? "AI 协作" : "AI Studio"}
        </div>
        <h2 className="mt-1 font-sans text-xl font-black text-[#2F2B28] dark:text-gray-100">
          {lang === "zh" ? "写作控制" : "Writing Controls"}
        </h2>
      </div>

      <SelectField
        label={lang === "zh" ? "文体" : "Genre"}
        value={project.generationSettings.genre}
        onChange={(value) =>
          onSettingsChange({
            ...project.generationSettings,
            genre: value as WritingGenre,
          })
        }
        options={WRITING_GENRES.map((genre) => ({
          value: genre.id,
          label: genre.label[lang],
        }))}
      />

      <SelectField
        label={lang === "zh" ? "节奏" : "Pacing"}
        value={project.generationSettings.pacing}
        onChange={(value) =>
          onSettingsChange({
            ...project.generationSettings,
            pacing: value as WorkspaceGenerationSettings["pacing"],
          })
        }
        options={[
          { value: "quiet", label: lang === "zh" ? "安静" : "Quiet" },
          { value: "balanced", label: lang === "zh" ? "平衡" : "Balanced" },
          { value: "page-turner", label: lang === "zh" ? "推进感" : "Page-turner" },
          { value: "lyrical", label: lang === "zh" ? "抒情" : "Lyrical" },
        ]}
      />

      <Field
        label={lang === "zh" ? "语气" : "Tone"}
        value={project.generationSettings.tone}
        onChange={(tone) =>
          onSettingsChange({
            ...project.generationSettings,
            tone,
          })
        }
      />

      <RangeField
        label={lang === "zh" ? "创造性" : "Creativity"}
        value={project.generationSettings.creativity}
        onChange={(creativity) =>
          onSettingsChange({
            ...project.generationSettings,
            creativity,
          })
        }
      />
      <RangeField
        label={lang === "zh" ? "对白密度" : "Dialogue Density"}
        value={project.generationSettings.dialogueDensity}
        onChange={(dialogueDensity) =>
          onSettingsChange({
            ...project.generationSettings,
            dialogueDensity,
          })
        }
      />
      <RangeField
        label={lang === "zh" ? "角色密度" : "Character Density"}
        value={project.generationSettings.characterDensity}
        onChange={(characterDensity) =>
          onSettingsChange({
            ...project.generationSettings,
            characterDensity,
          })
        }
      />

      <Panel title={lang === "zh" ? "Story Bible" : "Story Bible"}>
        <TextArea
          label={lang === "zh" ? "核心前提" : "Premise"}
          value={project.storyBible.premise}
          onChange={(premise) =>
            onBibleChange({ ...project.storyBible, premise })
          }
        />
        <TextArea
          label={lang === "zh" ? "结构" : "Structure"}
          value={project.storyBible.structure}
          onChange={(structure) =>
            onBibleChange({ ...project.storyBible, structure })
          }
        />
        <TextArea
          label={lang === "zh" ? "世界笔记" : "World Notes"}
          value={project.storyBible.worldNotes}
          onChange={(worldNotes) =>
            onBibleChange({ ...project.storyBible, worldNotes })
          }
        />
      </Panel>

      <Panel title={lang === "zh" ? "Writer Memory" : "Writer Memory"}>
        <TextArea
          label={lang === "zh" ? "作者声音" : "Voice"}
          value={project.writerMemory.voiceNotes}
          onChange={(voiceNotes) =>
            onWriterMemoryChange({
              ...project.writerMemory,
              voiceNotes,
              updatedAt: new Date().toISOString(),
            })
          }
        />
        <TextArea
          label={lang === "zh" ? "连续性" : "Continuity"}
          value={project.writerMemory.continuityNotes}
          onChange={(continuityNotes) =>
            onWriterMemoryChange({
              ...project.writerMemory,
              continuityNotes,
              updatedAt: new Date().toISOString(),
            })
          }
        />
      </Panel>

      <Panel title={lang === "zh" ? "Pipeline" : "Pipeline"}>
        <div className="space-y-2">
          {WRITING_PIPELINE_STAGES.map((stage, index) => (
            <div
              key={stage.id}
              className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-3 dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="font-sans text-xs font-black text-[#2F2B28] dark:text-gray-100">
                {index + 1}. {stage.label[lang]}
              </div>
              <p className="mt-1 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
                {stage.output}
              </p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title={lang === "zh" ? "当前阶段" : "Current Stage"}>
        <p className="font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
          {project.chapters.find(
            (chapter) => chapter.id === project.activeChapterId
          )?.stage ?? "chapter-outline"}
        </p>
      </Panel>
    </aside>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[1.25rem] border border-[#E8DED8] bg-[#FEFCF9] p-3 dark:border-gray-700 dark:bg-gray-950">
      <h3 className="mb-3 font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="font-sans text-xs font-black text-[#7D746D]">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-3 py-2 font-sans text-sm text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="font-sans text-xs font-black text-[#7D746D]">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-24 w-full resize-none rounded-2xl border border-[#E8DED8] bg-white px-3 py-2 font-sans text-sm leading-6 text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block">
      <span className="font-sans text-xs font-black text-[#7D746D]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-3 py-2 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function RangeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex justify-between font-sans text-xs font-black text-[#7D746D]">
        <span>{label}</span>
        <span>{Math.round(value * 100)}%</span>
      </span>
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full accent-[#FBB929]"
      />
    </label>
  );
}
