"use client";

type AmbientMode = "off" | "warm" | "paper" | "night";

interface AmbientControlsProps {
  mode: AmbientMode;
  focusMode: boolean;
  lang: "zh" | "en";
  onModeChange: (mode: AmbientMode) => void;
  onFocusModeChange: (enabled: boolean) => void;
}

const MODES: AmbientMode[] = ["off", "warm", "paper", "night"];

export function AmbientControls({
  mode,
  focusMode,
  lang,
  onModeChange,
  onFocusModeChange,
}: AmbientControlsProps) {
  const labels: Record<AmbientMode, string> =
    lang === "zh"
      ? {
          off: "关闭氛围",
          warm: "夜间暖光",
          paper: "纸张纹理",
          night: "深夜模式",
        }
      : {
          off: "Off",
          warm: "Warm light",
          paper: "Paper texture",
          night: "Deep night",
        };

  return (
    <div className="rounded-[1.25rem] border border-[#E8DED8] bg-white p-3 font-sans dark:border-gray-700 dark:bg-gray-900">
      <div className="mb-2 text-xs font-black uppercase tracking-[0.14em] text-[#7D746D] dark:text-gray-400">
        {lang === "zh" ? "阅读氛围" : "Ambient reader"}
      </div>
      <div className="flex flex-wrap gap-2">
        {MODES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onModeChange(item)}
            className={`rounded-full px-3 py-1.5 text-xs font-black transition-colors ${
              mode === item
                ? "bg-[#FBB929] text-[#2F2B28]"
                : "bg-[#F6F1EE] text-[#7D746D] hover:text-[#2F2B28] dark:bg-gray-800 dark:text-gray-300"
            }`}
          >
            {labels[item]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onFocusModeChange(!focusMode)}
          className={`rounded-full px-3 py-1.5 text-xs font-black transition-colors ${
            focusMode
              ? "bg-[#2F2B28] text-white dark:bg-white dark:text-[#2F2B28]"
              : "bg-[#F6F1EE] text-[#7D746D] hover:text-[#2F2B28] dark:bg-gray-800 dark:text-gray-300"
          }`}
        >
          {lang === "zh" ? "专注阅读" : "Focus mode"}
        </button>
      </div>
    </div>
  );
}

export type { AmbientMode };
