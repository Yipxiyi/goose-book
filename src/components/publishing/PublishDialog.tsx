"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type {
  BookVisibility,
  PublicAuthorProfile,
  PublicShareRecord,
  RemixPermission,
  SharedUniverseContributionMode,
  Story,
} from "@/types";

interface PublishDialogProps {
  authorDefaults: Partial<PublicAuthorProfile>;
  layerLabel: string;
  lang: "zh" | "en";
  open: boolean;
  sharedLayer: number;
  story: Story;
  onClose: () => void;
  onPublished: (
    payload: PublicShareRecord & { revokeToken: string; shareUrl: string }
  ) => void;
}

export function PublishDialog({
  authorDefaults,
  layerLabel,
  lang,
  open,
  sharedLayer,
  story,
  onClose,
  onPublished,
}: PublishDialogProps) {
  const [mounted, setMounted] = useState(false);
  const [visibility, setVisibility] = useState<BookVisibility>("unlisted");
  const [remixPermission, setRemixPermission] =
    useState<RemixPermission>("no-remix");
  const [sharedUniverseEnabled, setSharedUniverseEnabled] = useState(false);
  const [loreSummary, setLoreSummary] = useState("");
  const [worldConstraints, setWorldConstraints] = useState("");
  const [contributionMode, setContributionMode] =
    useState<SharedUniverseContributionMode>("guided");
  const [displayName, setDisplayName] = useState(
    authorDefaults.displayName ?? "Goose Book Author"
  );
  const [bio, setBio] = useState(authorDefaults.bio ?? "");
  const [themes, setThemes] = useState(authorDefaults.themes?.join(", ") ?? "");
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const publishButtonRef = useRef<HTMLButtonElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    previousActiveElementRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    publishButtonRef.current?.focus();

    return () => {
      previousActiveElementRef.current?.focus();
    };
  }, [open]);

  const handleDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      onClose();
      return;
    }

    if (event.key !== "Tab" || !dialogRef.current) {
      return;
    }

    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (!first || !last) {
      return;
    }

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!open || !mounted) {
    return null;
  }

  const handlePublish = async () => {
    setPublishing(true);
    setError("");
    try {
      const response = await fetch("/api/shares", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          story,
          sharedLayer,
          visibility,
          remixPermission,
          remixAttribution: story.remixAttribution,
          sharedUniverse: {
            enabled: sharedUniverseEnabled,
            loreSummary,
            worldConstraints,
            contributionMode,
          },
          author: {
            id: authorDefaults.id,
            displayName,
            bio,
            themes: themes
              .split(",")
              .map((theme) => theme.trim())
              .filter(Boolean),
          },
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Publish failed.");
      }
      onPublished(payload);
    } catch (publishError) {
      setError(
        publishError instanceof Error ? publishError.message : "Publish failed."
      );
    } finally {
      setPublishing(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2F2B28]/55 px-4 py-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-dialog-title"
        onKeyDown={handleDialogKeyDown}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[1.75rem] border border-[#E8DED8] bg-[#FEFCF9] p-6 shadow-[0_28px_80px_rgba(47,43,40,0.22)]"
      >
        <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
          {lang === "zh" ? "公开版本" : "Public Edition"}
        </div>
        <h2
          id="publish-dialog-title"
          className="mt-2 font-serif text-3xl font-bold text-[#2F2B28]"
        >
          {lang === "zh" ? "发布这本书" : "Publish this book"}
        </h2>
        <p className="mt-3 font-sans text-sm leading-6 text-[#7D746D]">
          {lang === "zh"
            ? `将当前 ${layerLabel} 层发布为安静的公开阅读页。Public 会进入 GooseHub 元数据索引；仅链接可见不会上架。Workspace 记忆和私密草稿不会被包含。`
            : `Publish the selected ${layerLabel} layer as a calm public reading page. Public editions are indexed in GooseHub metadata; unlisted editions stay link-only. Private workspace memory and drafts are not included.`}
        </p>

        <div className="mt-6 grid gap-4">
          <label className="block">
            <span className="font-sans text-xs font-black text-[#7D746D]">
              {lang === "zh" ? "可见性" : "Visibility"}
            </span>
            <select
              value={visibility}
              onChange={(event) =>
                setVisibility(event.target.value as BookVisibility)
              }
              className="mt-1 w-full rounded-2xl border border-[#E8DED8] bg-white px-3 py-3 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929]"
            >
              <option value="unlisted">
                {lang === "zh" ? "仅链接可见" : "Unlisted"}
              </option>
              <option value="public">
                {lang === "zh" ? "公开上架 GooseHub" : "Public on GooseHub"}
              </option>
            </select>
          </label>
          <label className="block">
            <span className="font-sans text-xs font-black text-[#7D746D]">
              {lang === "zh" ? "Remix 权限" : "Remix permission"}
            </span>
            <select
              value={remixPermission}
              onChange={(event) => {
                const nextPermission = event.target.value as RemixPermission;
                setRemixPermission(nextPermission);
                if (nextPermission === "no-remix") {
                  setSharedUniverseEnabled(false);
                }
              }}
              className="mt-1 w-full rounded-2xl border border-[#E8DED8] bg-white px-3 py-3 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929]"
            >
              <option value="no-remix">
                {lang === "zh" ? "不开放改编" : "No remix"}
              </option>
              <option value="remix-allowed">
                {lang === "zh" ? "允许改编" : "Remix allowed"}
              </option>
              <option value="attribution-required">
                {lang === "zh" ? "允许改编，必须署名" : "Attribution required"}
              </option>
              <option value="shared-universe-allowed">
                {lang === "zh"
                  ? "开放共享宇宙"
                  : "Shared universe allowed"}
              </option>
            </select>
          </label>
          <label className="flex items-center gap-3 rounded-2xl border border-[#E8DED8] bg-white px-3 py-3 font-sans text-sm font-bold text-[#2F2B28]">
            <input
              type="checkbox"
              checked={sharedUniverseEnabled}
              onChange={(event) => {
                const checked = event.target.checked;
                setSharedUniverseEnabled(checked);
                if (checked && remixPermission === "no-remix") {
                  setRemixPermission("shared-universe-allowed");
                }
              }}
              className="h-4 w-4 accent-[#FBB929]"
            />
            {lang === "zh" ? "开放为共享宇宙" : "Open as shared universe"}
          </label>
          {sharedUniverseEnabled && (
            <div className="grid gap-3 rounded-2xl border border-[#E8DED8] bg-white p-3">
              <label className="block">
                <span className="font-sans text-xs font-black text-[#7D746D]">
                  {lang === "zh" ? "世界观摘要" : "Lore summary"}
                </span>
                <textarea
                  value={loreSummary}
                  onChange={(event) => setLoreSummary(event.target.value)}
                  className="mt-1 h-20 w-full resize-none rounded-2xl border border-[#E8DED8] bg-[#FEFCF9] px-3 py-3 font-sans text-sm leading-6 text-[#2F2B28] outline-none focus:border-[#FBB929]"
                />
              </label>
              <label className="block">
                <span className="font-sans text-xs font-black text-[#7D746D]">
                  {lang === "zh" ? "创作约束" : "World constraints"}
                </span>
                <textarea
                  value={worldConstraints}
                  onChange={(event) => setWorldConstraints(event.target.value)}
                  className="mt-1 h-20 w-full resize-none rounded-2xl border border-[#E8DED8] bg-[#FEFCF9] px-3 py-3 font-sans text-sm leading-6 text-[#2F2B28] outline-none focus:border-[#FBB929]"
                />
              </label>
              <label className="block">
                <span className="font-sans text-xs font-black text-[#7D746D]">
                  {lang === "zh" ? "共创模式" : "Contribution mode"}
                </span>
                <select
                  value={contributionMode}
                  onChange={(event) =>
                    setContributionMode(
                      event.target.value as SharedUniverseContributionMode
                    )
                  }
                  className="mt-1 w-full rounded-2xl border border-[#E8DED8] bg-[#FEFCF9] px-3 py-3 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929]"
                >
                  <option value="closed">
                    {lang === "zh" ? "只保留世界观说明" : "Lore only"}
                  </option>
                  <option value="guided">
                    {lang === "zh" ? "按约束共创" : "Guided"}
                  </option>
                  <option value="open">
                    {lang === "zh" ? "开放探索" : "Open"}
                  </option>
                </select>
              </label>
            </div>
          )}
          <label className="block">
            <span className="font-sans text-xs font-black text-[#7D746D]">
              {lang === "zh" ? "作者名称" : "Author name"}
            </span>
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="mt-1 w-full rounded-2xl border border-[#E8DED8] bg-white px-3 py-3 font-sans text-sm text-[#2F2B28] outline-none focus:border-[#FBB929]"
            />
          </label>
          <label className="block">
            <span className="font-sans text-xs font-black text-[#7D746D]">
              {lang === "zh" ? "简介" : "Bio"}
            </span>
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              className="mt-1 h-24 w-full resize-none rounded-2xl border border-[#E8DED8] bg-white px-3 py-3 font-sans text-sm leading-6 text-[#2F2B28] outline-none focus:border-[#FBB929]"
            />
          </label>
          <label className="block">
            <span className="font-sans text-xs font-black text-[#7D746D]">
              {lang === "zh" ? "写作主题" : "Writing themes"}
            </span>
            <input
              value={themes}
              onChange={(event) => setThemes(event.target.value)}
              placeholder="memory, technology, cities"
              className="mt-1 w-full rounded-2xl border border-[#E8DED8] bg-white px-3 py-3 font-sans text-sm text-[#2F2B28] outline-none focus:border-[#FBB929]"
            />
          </label>
        </div>

        {error && (
          <p
            aria-live="polite"
            className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 font-sans text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            ref={publishButtonRef}
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#E8DED8] bg-white px-5 py-3 font-sans text-sm font-black text-[#2F2B28]"
          >
            {lang === "zh" ? "取消" : "Cancel"}
          </button>
          <button
            type="button"
            onClick={() => void handlePublish()}
            disabled={publishing || !displayName.trim()}
            className="rounded-full bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] disabled:opacity-50"
          >
            {publishing
              ? lang === "zh"
                ? "发布中"
                : "Publishing"
              : lang === "zh"
              ? "发布"
              : "Publish"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
