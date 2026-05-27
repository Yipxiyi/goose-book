"use client";

import { useEffect, useState } from "react";
import {
  BookmarkSimple,
  BookOpen,
  Copy,
  ShareNetwork,
  XLogo,
} from "@phosphor-icons/react";
import { getLayerByLevel } from "@/constants";
import { useStoryStore } from "@/lib/stores/storyStore";
import type { NarrativeStyle, PublicShareRecord, Story } from "@/types";
import { recordPublicEngagement } from "./PublicEngagementTracker";

interface PublicReaderActionsProps {
  eventToken?: string;
  readHref: string;
  record: PublicShareRecord;
  shareUrl: string;
}

const SYSTEM_NARRATIVE_STYLES: NarrativeStyle[] = [
  "story",
  "detective",
  "timeTravel",
  "conversation",
  "experiment",
  "poetic",
  "dictionary",
  "casual",
];

function normalizeNarrativeStyle(value: string): NarrativeStyle {
  if (value.startsWith("custom:")) {
    return value as NarrativeStyle;
  }

  return SYSTEM_NARRATIVE_STYLES.includes(value as NarrativeStyle)
    ? (value as NarrativeStyle)
    : "story";
}

function buildStoryFromPublicShare(
  record: PublicShareRecord,
  shelfIds: string[]
): Story {
  const layer = getLayerByLevel(record.sharedLayer);
  const now = new Date().toISOString();

  return {
    id: `shared-${record.id}`,
    createdAt: record.generatedAt ?? record.publishedAt,
    topic: record.title,
    title: record.title,
    subtitle: record.subtitle,
    language: record.language,
    layers: [
      {
        id: `${record.id}-layer-${record.sharedLayer}`,
        level: record.sharedLayer,
        codeName: layer.code,
        title: record.title,
        content: record.content,
        readTime: record.readingTime,
        keyTakeaway: record.summary,
      },
    ],
    currentLayer: record.sharedLayer,
    narrativeStyle: normalizeNarrativeStyle(record.narrativeStyle),
    narrativeStyleName: record.narrativeStyle,
    estimatedReadTime: record.readingTime,
    tags: record.author.themes,
    curiosityLinks: [],
    isFavorited: false,
    readProgress: 0,
    sourceReferences: [record.sourceTitle, record.sourceUrl].filter(
      Boolean
    ) as string[],
    sourceType: "manual",
    sourceUrl: `/share/${record.id}`,
    sourceTitle: record.title,
    sourceSite: "GooseHub",
    suggestedLayer: record.sharedLayer,
    feedback: [],
    cover: record.cover,
    remixAttribution: record.remixAttribution,
    remixPermission: record.remixPermission,
    sharedUniverse: record.sharedUniverse,
    shelfIds,
    chapters: record.chapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      order: chapter.order,
      layerLevel: record.sharedLayer,
      anchor: chapter.id,
      content: chapter.content,
      estimatedReadTime: chapter.estimatedReadTime,
    })),
    updatedAt: now,
  };
}

export function PublicReaderActions({
  eventToken,
  readHref,
  record,
  shareUrl,
}: PublicReaderActionsProps) {
  const [isSaveOpen, setIsSaveOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [selectedShelfId, setSelectedShelfId] = useState("all");
  const [saveMessage, setSaveMessage] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const {
    addStory,
    loadShelves,
    loadStories,
    saveShelfAction,
    shelves,
    updateStory,
  } = useStoryStore();
  const lang = record.language.startsWith("zh") ? "zh" : "en";

  useEffect(() => {
    void loadStories();
    void loadShelves();
  }, [loadShelves, loadStories]);

  const handleConfirmSave = async () => {
    await Promise.all([loadStories(), loadShelves()]);
    const { shelves: currentShelves, stories: currentStories } =
      useStoryStore.getState();
    const storyId = `shared-${record.id}`;
    const existingStory = currentStories.find((item) => item.id === storyId);
    const nextShelfIds =
      selectedShelfId === "all"
        ? existingStory?.shelfIds ?? []
        : Array.from(
            new Set([...(existingStory?.shelfIds ?? []), selectedShelfId])
          );
    const story = buildStoryFromPublicShare(record, nextShelfIds);

    if (existingStory) {
      await updateStory({
        ...existingStory,
        ...story,
        readProgress: existingStory.readProgress,
        lastReadAt: existingStory.lastReadAt,
      });
    } else {
      await addStory(story);
    }

    if (selectedShelfId !== "all") {
      const shelf = currentShelves.find((item) => item.id === selectedShelfId);
      if (shelf && !shelf.storyIds.includes(story.id)) {
        await saveShelfAction({
          ...shelf,
          storyIds: [...shelf.storyIds, story.id],
          updatedAt: new Date().toISOString(),
        });
      }
    }

    recordPublicEngagement(record.id, "save", eventToken);
    setSaveMessage(
      lang === "zh"
        ? "已保存到书架。"
        : "Saved to your books."
    );
    setIsSaveOpen(false);
  };

  const copyShareText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      recordPublicEngagement(record.id, "share", eventToken);
      setShareMessage(lang === "zh" ? "已复制分享内容。" : "Share text copied.");
    } catch {
      setShareMessage(
        lang === "zh"
          ? "浏览器暂时不允许复制，请手动复制页面链接。"
          : "Copy is blocked by the browser. Please copy the page link manually."
      );
    }
  };

  return (
    <>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href={readHref} className="gb-button-primary rounded-full">
          <BookOpen size={17} weight="bold" />
          {lang === "zh" ? "进入阅读" : "Start Reading"}
        </a>
        <button
          type="button"
          onClick={() => {
            setSaveMessage("");
            setIsSaveOpen(true);
          }}
          className="gb-button-secondary rounded-full"
        >
          <BookmarkSimple size={17} weight="bold" />
          {lang === "zh" ? "保存到书架" : "Save to Shelf"}
        </button>
        <button
          type="button"
          onClick={() => {
            setShareMessage("");
            setIsShareOpen(true);
          }}
          className="gb-button-secondary rounded-full sm:ml-auto"
        >
          <ShareNetwork size={17} weight="bold" />
          {lang === "zh" ? "分享" : "Share"}
        </button>
      </div>

      {saveMessage && (
        <p className="mt-3 font-sans text-sm font-bold text-[#6B8F3A]">
          {saveMessage}
        </p>
      )}

      {shareMessage && (
        <p className="mt-3 font-sans text-sm font-bold text-[#6B8F3A]">
          {shareMessage}
        </p>
      )}

      {isSaveOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2F2B28]/55 px-4">
          <div className="w-full max-w-md rounded-[1.5rem] border border-[#E8DED8] bg-[#FEFCF9] p-5 shadow-[0_24px_60px_rgba(47,43,40,0.18)]">
            <h2 className="font-sans text-lg font-black text-[#2F2B28]">
              {lang === "zh" ? "保存公开图书" : "Save public book"}
            </h2>
            <p className="mt-2 font-sans text-sm leading-6 text-[#7D746D]">
              {lang === "zh"
                ? "这本书会先保存到我的所有图书。你也可以同时加入一个书架。"
                : "This book will be saved to My Books. You can also add it to a shelf."}
            </p>
            <label className="mt-4 block">
              <span className="font-sans text-xs font-black text-[#7D746D]">
                {lang === "zh" ? "加入书架" : "Add to shelf"}
              </span>
              <select
                value={selectedShelfId}
                onChange={(event) => setSelectedShelfId(event.target.value)}
                className="gb-select mt-1 w-full"
              >
                <option value="all">
                  {lang === "zh" ? "不加入书架" : "No shelf"}
                </option>
                {shelves.map((shelf) => (
                  <option key={shelf.id} value={shelf.id}>
                    {shelf.title}
                  </option>
                ))}
              </select>
            </label>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsSaveOpen(false)}
                className="gb-button-secondary rounded-full"
              >
                {lang === "zh" ? "取消" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmSave()}
                className="gb-button-primary rounded-full"
              >
                {lang === "zh" ? "确认保存" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {isShareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2F2B28]/55 px-4">
          <div className="w-full max-w-md rounded-[1.5rem] border border-[#E8DED8] bg-[#FEFCF9] p-5 shadow-[0_24px_60px_rgba(47,43,40,0.18)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-sans text-lg font-black text-[#2F2B28]">
                  {lang === "zh" ? "分享这本书" : "Share this book"}
                </h2>
                <p className="mt-2 font-sans text-sm leading-6 text-[#7D746D]">
                  {record.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsShareOpen(false)}
                className="rounded-full border border-[#E8DED8] bg-white px-3 py-1.5 font-sans text-sm font-black text-[#7D746D]"
              >
                {lang === "zh" ? "关闭" : "Close"}
              </button>
            </div>
            <div className="mt-5 grid gap-3">
              <a
                href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(
                  shareUrl
                )}&text=${encodeURIComponent(record.title)}`}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  recordPublicEngagement(record.id, "share", eventToken)
                }
                className="gb-button-secondary justify-start rounded-2xl"
              >
                <XLogo size={17} weight="bold" />
                {lang === "zh" ? "分享到 X" : "Share to X"}
              </a>
              <button
                type="button"
                onClick={() =>
                  void copyShareText(`${record.title}\n${shareUrl}`)
                }
                className="gb-button-secondary justify-start rounded-2xl"
              >
                <ShareNetwork size={17} weight="bold" />
                {lang === "zh" ? "复制小红书分享文案" : "Copy Xiaohongshu text"}
              </button>
              <button
                type="button"
                onClick={() => void copyShareText(shareUrl)}
                className="gb-button-secondary justify-start rounded-2xl"
              >
                <Copy size={17} weight="bold" />
                {lang === "zh" ? "复制链接" : "Copy link"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
