"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GitFork, X } from "@phosphor-icons/react";
import {
  canForkPublicShare,
  createBookProjectFromPublicShare,
} from "@/lib/services/remix";
import { useStoryStore } from "@/lib/stores/storyStore";
import type { PublicShareRecord, RemixType } from "@/types";

interface RemixDialogProps {
  record: PublicShareRecord;
}

const REMIX_TYPES: Array<{ value: RemixType; label: string; note: string }> = [
  {
    value: "alternate-ending",
    label: "Alternate Ending",
    note: "Change where the book lands.",
  },
  {
    value: "perspective-shift",
    label: "Perspective Shift",
    note: "Retell from another voice.",
  },
  {
    value: "shared-universe",
    label: "Shared Universe",
    note: "Extend the world or lore.",
  },
  {
    value: "prose-rewrite",
    label: "Prose Rewrite",
    note: "Transform the style and rhythm.",
  },
  {
    value: "translation-remix",
    label: "Translation Remix",
    note: "Adapt the work for another language.",
  },
];

export function RemixDialog({ record }: RemixDialogProps) {
  const router = useRouter();
  const saveBookProjectAction = useStoryStore(
    (state) => state.saveBookProjectAction
  );
  const [open, setOpen] = useState(false);
  const [remixType, setRemixType] = useState<RemixType>("prose-rewrite");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const canFork = canForkPublicShare(record);

  const handleFork = async () => {
    setSaving(true);
    setError("");

    try {
      const project = createBookProjectFromPublicShare(record, remixType);
      await saveBookProjectAction(project);
      router.push(`/workspace?id=${project.id}`);
    } catch (forkError) {
      setError(
        forkError instanceof Error
          ? forkError.message
          : "Could not fork this edition."
      );
      setSaving(false);
    }
  };

  if (!canFork) {
    return (
      <div className="mt-5 rounded-2xl border border-[#E8DED8] bg-white p-4 font-sans text-sm leading-6 text-[#7D746D]">
        This edition is not open for remixing.
      </div>
    );
  }

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00]"
      >
        <GitFork size={18} weight="bold" />
        Fork into Workspace
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2F2B28]/55 px-4 py-6">
          <div className="w-full max-w-xl rounded-[1.75rem] border border-[#E8DED8] bg-[#FEFCF9] p-6 shadow-[0_28px_80px_rgba(47,43,40,0.22)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
                  Remix
                </div>
                <h2 className="mt-2 font-serif text-3xl font-bold text-[#2F2B28]">
                  Fork this edition
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full border border-[#E8DED8] bg-white p-2 text-[#7D746D]"
                aria-label="Close remix dialog"
              >
                <X size={18} weight="bold" />
              </button>
            </div>
            <p className="mt-3 font-sans text-sm leading-6 text-[#7D746D]">
              The book will be copied into your local Workspace with attribution
              and lineage preserved. Private author memory is not included.
            </p>

            <div className="mt-5 grid gap-3">
              {REMIX_TYPES.map((type) => (
                <label
                  key={type.value}
                  className="flex cursor-pointer gap-3 rounded-2xl border border-[#E8DED8] bg-white p-3"
                >
                  <input
                    type="radio"
                    name="remix-type"
                    value={type.value}
                    checked={remixType === type.value}
                    onChange={() => setRemixType(type.value)}
                    className="mt-1 h-4 w-4 accent-[#FBB929]"
                  />
                  <span>
                    <span className="block font-sans text-sm font-black text-[#2F2B28]">
                      {type.label}
                    </span>
                    <span className="block font-sans text-sm text-[#7D746D]">
                      {type.note}
                    </span>
                  </span>
                </label>
              ))}
            </div>

            {error && (
              <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 font-sans text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full border border-[#E8DED8] bg-white px-5 py-3 font-sans text-sm font-black text-[#2F2B28]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleFork()}
                disabled={saving}
                className="rounded-full bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] disabled:opacity-50"
              >
                {saving ? "Forking" : "Fork"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
