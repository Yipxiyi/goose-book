"use client";

import { X } from "@phosphor-icons/react";

interface BottomSheetProps {
  children: React.ReactNode;
  description?: string;
  onClose: () => void;
  open: boolean;
  title: string;
}

export function BottomSheet({
  children,
  description,
  onClose,
  open,
  title,
}: BottomSheetProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end bg-[#2F2B28]/36 p-3 backdrop-blur-sm md:items-center md:justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Close sheet backdrop"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <section className="relative max-h-[86dvh] w-full overflow-hidden rounded-t-[1.75rem] border border-[#E8DED8] bg-white shadow-[0_-16px_42px_rgba(47,43,40,0.18)] dark:border-gray-800 dark:bg-gray-950 md:max-w-2xl md:rounded-[1.75rem]">
        <div className="flex items-start justify-between gap-4 border-b border-[#E8DED8] px-5 py-4 dark:border-gray-800">
          <div className="min-w-0">
            <h2 className="truncate font-sans text-lg font-black text-[#2F2B28] dark:text-gray-100">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm leading-5 text-[#7D746D] dark:text-gray-400">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="gb-focus-ring inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E8DED8] bg-[#F6F1EE] text-[#7D746D] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            aria-label="Close"
          >
            <X size={18} weight="bold" />
          </button>
        </div>
        <div className="max-h-[calc(86dvh-5.5rem)] overflow-y-auto px-5 py-5">
          {children}
        </div>
      </section>
    </div>
  );
}
