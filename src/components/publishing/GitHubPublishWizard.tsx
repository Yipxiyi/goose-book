"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowSquareOut,
  ChatCircleText,
  CheckCircle,
  DownloadSimple,
  GithubLogo,
  ImageSquare,
  Star,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import {
  buildDefaultPublicationRepoName,
  buildGitHubPublicationRecord,
  buildPublicationPackage,
  buildUploadedPublicationCover,
  downloadPublicationPackage,
  getGitHubConnectionSnapshot,
  normalizeGitHubRepoName,
  publishToGitHub,
  startGitHubConnection,
} from "@/lib/services";
import { savePublicationRecord } from "@/lib/storage";
import type {
  BookProject,
  BookVisibility,
  GitHubConnection,
  GitHubPublicationRecord,
  PublicationAuthor,
  PublicationCoverInput,
  PublicationLicense,
  PublicationPackage,
  Story,
} from "@/types";

type WizardStep =
  | "choose"
  | "visibility"
  | "cover"
  | "repo"
  | "interaction"
  | "review"
  | "publish";

interface GitHubPublishWizardProps {
  authorDefaults: PublicationAuthor;
  bookProject?: BookProject;
  lang: "zh" | "en";
  onClose: () => void;
  onPublished?: (record: GitHubPublicationRecord) => void;
  open: boolean;
  story?: Story;
}

const STEPS: WizardStep[] = [
  "choose",
  "visibility",
  "cover",
  "repo",
  "interaction",
  "review",
  "publish",
];

export function GitHubPublishWizard({
  authorDefaults,
  bookProject,
  lang,
  onClose,
  onPublished,
  open,
  story,
}: GitHubPublishWizardProps) {
  const sourceStory = story;
  const sourceTitle = bookProject?.title ?? sourceStory?.title ?? "Goose Book";
  const [step, setStep] = useState<WizardStep>("choose");
  const [visibility, setVisibility] = useState<BookVisibility>("public");
  const [license, setLicense] =
    useState<PublicationLicense>("all-rights-reserved");
  const [repoName, setRepoName] = useState(buildDefaultPublicationRepoName(sourceTitle));
  const [repoDescription, setRepoDescription] = useState(
    `Published with Goose Book: ${sourceTitle}`
  );
  const [coverInput, setCoverInput] = useState<PublicationCoverInput>({
    mode: "procedural",
  });
  const [coverPreviewUrl, setCoverPreviewUrl] = useState("");
  const [coverError, setCoverError] = useState("");
  const [commentsEnabled, setCommentsEnabled] = useState(true);
  const [ratingsEnabled, setRatingsEnabled] = useState(true);
  const [connection, setConnection] = useState<GitHubConnection | null>(null);
  const [configured, setConfigured] = useState(true);
  const [consent, setConsent] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [publishedRecord, setPublishedRecord] =
    useState<GitHubPublicationRecord | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    setStep("choose");
    setVisibility("public");
    setLicense("all-rights-reserved");
    setRepoName(buildDefaultPublicationRepoName(sourceTitle));
    setRepoDescription(`Published with Goose Book: ${sourceTitle}`);
    setCoverInput({ mode: "procedural" });
    setCoverPreviewUrl("");
    setCoverError("");
    setCommentsEnabled(true);
    setRatingsEnabled(true);
    setConsent(false);
    setPublishing(false);
    setError("");
    setPublishedRecord(null);

    let disposed = false;
    void getGitHubConnectionSnapshot()
      .then((snapshot) => {
        if (disposed) {
          return;
        }
        setConfigured(snapshot.configured);
        setConnection(snapshot.connection);
      })
      .catch(() => {
        if (!disposed) {
          setConfigured(false);
          setConnection(null);
        }
      });

    return () => {
      disposed = true;
    };
  }, [open, sourceTitle]);

  const pkg: PublicationPackage | null = useMemo(() => {
    if (!sourceStory && !bookProject) {
      return null;
    }

    return buildPublicationPackage({
      source: {
        story: sourceStory,
        bookProject,
      },
      visibility,
      repoOwner: connection?.login ?? authorDefaults.githubLogin ?? "github-user",
      repoName: normalizeGitHubRepoName(repoName),
      author: {
        ...authorDefaults,
        githubLogin: connection?.login ?? authorDefaults.githubLogin,
        githubUrl: connection?.htmlUrl ?? authorDefaults.githubUrl,
      },
      appVersion: undefined,
      license,
      cover: coverInput,
    });
  }, [
    authorDefaults,
    bookProject,
    connection?.htmlUrl,
    connection?.login,
    coverInput,
    license,
    repoName,
    sourceStory,
    visibility,
  ]);

  if (!open || !pkg) {
    return null;
  }

  const activePackage = pkg;
  const stepIndex = STEPS.indexOf(step);
  const canAutoPublish = Boolean(configured && connection);
  const nextRequiresGitHubConnection = step === "repo" && !canAutoPublish;
  const needsPublicConsent = visibility === "public";
  const canPublish =
    !publishing && (!needsPublicConsent || consent) && Boolean(repoName.trim());

  const goNext = () => {
    if (nextRequiresGitHubConnection) {
      return;
    }

    setStep(STEPS[Math.min(stepIndex + 1, STEPS.length - 1)] ?? "publish");
  };
  const goBack = () => {
    setStep(STEPS[Math.max(stepIndex - 1, 0)] ?? "choose");
  };

  const handlePublish = async () => {
    if (!canPublish) {
      return;
    }

    setPublishing(true);
    setError("");
    try {
      const result = await publishToGitHub({
        bookProject,
        branch: "main",
        package: activePackage,
        repoDescription,
        repoName: normalizeGitHubRepoName(repoName),
        story: sourceStory,
        useExistingRepo: false,
        visibility,
        commentsEnabled,
        ratingsEnabled,
      });
      const record = buildGitHubPublicationRecord({
        result,
        title: sourceTitle,
        visibility,
        localStoryId: sourceStory?.id,
        localBookProjectId: bookProject?.id,
      });
      await savePublicationRecord(record);
      setPublishedRecord(record);
      onPublished?.(record);
    } catch (publishError) {
      setError(
        publishError instanceof Error
          ? publishError.message
          : "GitHub publishing failed."
      );
    } finally {
      setPublishing(false);
    }
  };

  const handleDownload = () => {
    downloadPublicationPackage(activePackage);
  };

  const handleCoverFile = async (file: File | undefined) => {
    if (!file) {
      return;
    }

    setCoverError("");
    try {
      const nextCover = await buildUploadedPublicationCover(file);
      setCoverInput(nextCover);
      setCoverPreviewUrl(nextCover.content ?? "");
    } catch (coverBuildError) {
      setCoverError(
        coverBuildError instanceof Error
          ? coverBuildError.message
          : "Cover upload failed."
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex min-h-[100dvh] items-center justify-center overflow-y-auto bg-[#2F2B28]/45 px-3 py-3 backdrop-blur-sm sm:px-4 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="github-publish-title"
    >
      <div className="max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl overflow-y-auto rounded-[2rem] border border-[#E8DED8] bg-white p-5 shadow-[0_28px_80px_rgba(47,43,40,0.22)] dark:border-gray-700 dark:bg-gray-900 sm:max-h-[calc(100dvh-3rem)] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
              <GithubLogo size={18} weight="bold" />
              GitHub Publishing
            </div>
            <h2
              id="github-publish-title"
              className="mt-2 font-sans text-2xl font-black text-[#2F2B28] dark:text-gray-100"
            >
              {lang === "zh" ? "发布到 GitHub 仓库" : "Publish to GitHub"}
            </h2>
            <p className="mt-2 max-w-2xl font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
              {lang === "zh"
                ? "Goose Book 会打包图书、创建干净仓库，并把公开源文件保留在你自己的 GitHub 账号下。"
                : "Goose Book packages the book, creates a clean repository, and keeps the public source under your GitHub account."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#E8DED8] p-2 text-[#7D746D] hover:border-[#FBB929] dark:border-gray-700 dark:text-gray-300"
            aria-label={lang === "zh" ? "关闭" : "Close"}
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        <div className="mt-5 grid gap-2" style={{ gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))` }}>
          {STEPS.map((item, index) => (
            <button
              key={item}
              type="button"
              onClick={() => setStep(item)}
              className={`h-2 rounded-full ${
                index <= stepIndex ? "bg-[#FBB929]" : "bg-[#F6F1EE] dark:bg-gray-800"
              }`}
              aria-label={item}
            />
          ))}
        </div>

        <div className="mt-6">{renderStep()}</div>

        {error && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 font-sans text-sm leading-6 text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">
            <div className="font-black">
              {lang === "zh" ? "自动发布失败" : "Automatic publishing failed"}
            </div>
            <div className="mt-1">{error}</div>
            <button
              type="button"
              onClick={handleDownload}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-sans text-sm font-black text-[#2F2B28] dark:bg-gray-900 dark:text-gray-100"
            >
              <DownloadSimple size={16} weight="bold" />
              {lang === "zh" ? "下载手动发布包" : "Download package"}
            </button>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8DED8] pt-4 dark:border-gray-800">
          <button
            type="button"
            onClick={stepIndex === 0 ? onClose : goBack}
            className="rounded-full border border-[#E8DED8] px-5 py-2.5 font-sans text-sm font-black text-[#7D746D] hover:border-[#FBB929] dark:border-gray-700 dark:text-gray-300"
          >
            {stepIndex === 0
              ? lang === "zh"
                ? "取消"
                : "Cancel"
              : lang === "zh"
              ? "上一步"
              : "Back"}
          </button>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-5 py-2.5 font-sans text-sm font-black text-[#2F2B28] hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            >
              <DownloadSimple size={16} weight="bold" />
              {lang === "zh" ? "下载包" : "Download"}
            </button>
            {step === "publish" ? (
              <button
                type="button"
                onClick={() => void handlePublish()}
                disabled={!canPublish || !canAutoPublish}
                className="inline-flex items-center gap-2 rounded-full bg-[#FBB929] px-5 py-2.5 font-sans text-sm font-black text-[#2F2B28] hover:bg-[#E89B00] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <GithubLogo size={16} weight="bold" />
                {publishing
                  ? lang === "zh"
                    ? "发布中"
                    : "Publishing"
                  : lang === "zh"
                  ? "发布到 GitHub"
                  : "Publish to GitHub"}
              </button>
            ) : (
              <button
                type="button"
                onClick={goNext}
                disabled={nextRequiresGitHubConnection}
                className="rounded-full bg-[#FBB929] px-5 py-2.5 font-sans text-sm font-black text-[#2F2B28] hover:bg-[#E89B00] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {lang === "zh" ? "下一步" : "Next"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  function renderStep() {
    if (publishedRecord) {
      return (
        <div className="rounded-[24px] border border-[#D8E8D8] bg-[#F3FBF1] p-5 dark:border-emerald-800/40 dark:bg-emerald-900/20">
          <div className="flex items-center gap-2 font-sans text-lg font-black text-[#2F2B28] dark:text-gray-100">
            <CheckCircle size={22} weight="bold" />
            {lang === "zh" ? "你的书已发布到 GitHub。" : "Your book is published on GitHub."}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={publishedRecord.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28]"
            >
              <ArrowSquareOut size={16} weight="bold" />
              {lang === "zh" ? "打开仓库" : "Open repository"}
            </a>
            <CopyButton value={publishedRecord.rawBookUrl} label={lang === "zh" ? "复制正文链接" : "Copy book link"} />
            <CopyButton value={publishedRecord.rawManifestUrl} label={lang === "zh" ? "复制 Manifest" : "Copy manifest"} />
          </div>
        </div>
      );
    }

    if (step === "choose") {
      return (
        <Panel title={lang === "zh" ? "选择发布内容" : "Choose what to publish"}>
          <InfoGrid
            items={[
              [lang === "zh" ? "标题" : "Title", sourceTitle],
              [
                lang === "zh" ? "来源" : "Source",
                bookProject
                  ? lang === "zh"
                    ? "Workspace final manuscript"
                    : "Workspace final manuscript"
                  : lang === "zh"
                  ? "Generated story"
                  : "Generated story",
              ],
              [
                lang === "zh" ? "章节" : "Chapters",
                String(activePackage.files.filter((file) => file.path.startsWith("chapters/")).length),
              ],
              [lang === "zh" ? "默认策略" : "Default", lang === "zh" ? "只发布可读正文" : "Readable manuscript only"],
            ]}
          />
        </Panel>
      );
    }

    if (step === "visibility") {
      return (
        <Panel title={lang === "zh" ? "可见性" : "Visibility"}>
          <div className="grid gap-3 sm:grid-cols-3">
            {(["public", "unlisted", "private"] as BookVisibility[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setVisibility(item)}
                className={`rounded-[20px] border p-4 text-left font-sans transition-colors ${
                  visibility === item
                    ? "border-[#FBB929] bg-[#FFF5D6]"
                    : "border-[#E8DED8] bg-white hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900"
                }`}
              >
                <div className="font-black capitalize text-[#2F2B28] dark:text-gray-100">
                  {item}
                </div>
                <div className="mt-2 text-sm leading-6 text-[#7D746D] dark:text-gray-400">
                  {item === "public"
                    ? lang === "zh"
                      ? "公开仓库，之后可进入 GooseHub 索引。"
                      : "Public repo, registry-ready later."
                    : item === "unlisted"
                    ? lang === "zh"
                      ? "公开仓库，但默认不进入 GooseHub。"
                      : "Public repo, not listed by default."
                    : lang === "zh"
                    ? "私有仓库，不能公开展示。"
                    : "Private repo, not publicly readable."}
                </div>
              </button>
            ))}
          </div>
          {visibility === "public" && (
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 font-sans text-sm leading-6 text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">
              {lang === "zh"
                ? "Public GitHub repositories can be viewed by anyone. Do not publish private notes, sensitive data, or copyrighted material you do not have rights to share."
                : "Public GitHub repositories can be viewed by anyone. Do not publish private notes, sensitive data, or copyrighted material you do not have rights to share."}
            </div>
          )}
        </Panel>
      );
    }

    if (step === "repo") {
      return (
        <Panel title={lang === "zh" ? "仓库设置" : "Repository setup"}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={lang === "zh" ? "Owner" : "Owner"}>
              <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm font-bold text-[#2F2B28] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
                {connection?.login ?? (lang === "zh" ? "尚未连接" : "Not connected")}
              </div>
            </Field>
            <Field label={lang === "zh" ? "Repository name" : "Repository name"}>
              <input
                value={repoName}
                onChange={(event) => setRepoName(normalizeGitHubRepoName(event.target.value))}
                className="w-full rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              />
            </Field>
          </div>
          <Field label={lang === "zh" ? "Description" : "Description"}>
            <textarea
              value={repoDescription}
              onChange={(event) => setRepoDescription(event.target.value.slice(0, 240))}
              className="h-24 w-full resize-none rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm leading-6 text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </Field>
          <Field label={lang === "zh" ? "License" : "License"}>
            <select
              value={license}
              onChange={(event) => setLicense(event.target.value as PublicationLicense)}
              className="gb-select w-full"
            >
              <option value="all-rights-reserved">All rights reserved</option>
              <option value="cc-by-4.0">CC BY 4.0</option>
              <option value="cc-by-nc-4.0">CC BY-NC 4.0</option>
              <option value="cc0">CC0</option>
              <option value="mit">MIT</option>
            </select>
            <p className="mt-2 font-sans text-xs leading-5 text-[#7D746D] dark:text-gray-400">
              {lang === "zh"
                ? "Goose Book 并不持有该书版权；除非你主动授权，版权归你所有。"
                : "Goose Book does not own this book; unless you explicitly license it, the copyright remains yours."}
            </p>
          </Field>
          {!connection && (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 font-sans text-sm leading-6 text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300 sm:flex-row sm:items-center sm:justify-between">
              <span>
                {configured
                  ? lang === "zh"
                    ? "继续发布前需要先连接 GitHub；未连接时只能下载 ZIP 手动发布。"
                    : "Connect GitHub before continuing to publish, or download the ZIP package for manual publishing."
                  : lang === "zh"
                  ? "此部署未配置 GitHub App，只能下载 ZIP 手动发布。"
                  : "This deployment has no GitHub App configured. Use the ZIP package for manual publishing."}
              </span>
              {configured && (
                <button
                  type="button"
                  onClick={startGitHubConnection}
                  className="rounded-full bg-white px-4 py-2 font-sans text-sm font-black text-[#2F2B28] dark:bg-gray-900 dark:text-gray-100"
                >
                  {lang === "zh" ? "连接 GitHub" : "Connect GitHub"}
                </button>
              )}
            </div>
          )}
        </Panel>
      );
    }

    if (step === "cover") {
      return (
        <Panel title={lang === "zh" ? "封面" : "Cover"}>
          <div className="grid gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
            <div className="flex aspect-[2/3] items-center justify-center overflow-hidden rounded-[24px] border border-[#E8DED8] bg-[#F6F1EE] dark:border-gray-700 dark:bg-gray-800">
              {coverPreviewUrl ? (
                <div
                  aria-label={lang === "zh" ? "自定义封面预览" : "Custom cover preview"}
                  className="h-full w-full bg-cover bg-center"
                  role="img"
                  style={{ backgroundImage: `url(${coverPreviewUrl})` }}
                />
              ) : (
                <div className="grid gap-2 text-center font-sans text-sm font-black text-[#E89B00]">
                  <ImageSquare className="mx-auto" size={34} weight="duotone" />
                  {lang === "zh" ? "生成封面" : "Generated cover"}
                </div>
              )}
            </div>
            <div className="grid content-start gap-3">
              <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 font-sans text-sm leading-6 text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                {lang === "zh"
                  ? "上传 PNG、JPG 或 WebP，最大 8MB。Goose Book 会裁成 2:3 并写入作者自己的 GitHub 仓库。"
                  : "Upload PNG, JPG, or WebP up to 8MB. Goose Book crops it to 2:3 and stores it in the author's GitHub repository."}
              </div>
              <input
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => {
                  void handleCoverFile(event.target.files?.[0]);
                }}
                className="block w-full rounded-2xl border border-[#E8DED8] bg-white px-4 py-3 font-sans text-sm font-bold text-[#2F2B28] file:mr-4 file:rounded-full file:border-0 file:bg-[#FBB929] file:px-4 file:py-2 file:font-sans file:text-sm file:font-black file:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                type="file"
              />
              {coverInput.mode === "uploaded" && (
                <button
                  type="button"
                  onClick={() => {
                    setCoverInput({ mode: "procedural" });
                    setCoverPreviewUrl("");
                    setCoverError("");
                  }}
                  className="w-fit rounded-full border border-[#E8DED8] bg-white px-4 py-2 font-sans text-sm font-black text-[#2F2B28] hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                >
                  {lang === "zh" ? "恢复生成封面" : "Revert to generated cover"}
                </button>
              )}
              {coverError && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 font-sans text-sm leading-6 text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">
                  {coverError}
                </div>
              )}
            </div>
          </div>
        </Panel>
      );
    }

    if (step === "interaction") {
      return (
        <Panel title={lang === "zh" ? "读者互动" : "Reader interactions"}>
          <div className="grid gap-3 sm:grid-cols-2">
            <ToggleCard
              checked={commentsEnabled}
              description={
                lang === "zh"
                  ? "读者评论会写入这本书仓库里的 GitHub Discussion。"
                  : "Reader comments are stored in a GitHub Discussion inside this book repository."
              }
              icon={<ChatCircleText size={21} weight="bold" />}
              label={lang === "zh" ? "启用评论" : "Enable comments"}
              onChange={setCommentsEnabled}
            />
            <ToggleCard
              checked={ratingsEnabled}
              description={
                lang === "zh"
                  ? "评分会写入独立 Discussion，并在 GooseHub 聚合显示。"
                  : "Ratings are stored in a separate Discussion and aggregated in GooseHub."
              }
              icon={<Star size={21} weight="bold" />}
              label={lang === "zh" ? "启用评分" : "Enable ratings"}
              onChange={setRatingsEnabled}
            />
          </div>
          {(commentsEnabled || ratingsEnabled) && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 font-sans text-sm leading-6 text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">
              {lang === "zh"
                ? "仓库需要启用 GitHub Discussions。若 GitHub 拒绝创建 Discussion，本次发布会停止并给出明确提示。"
                : "The repository must have GitHub Discussions enabled. If GitHub refuses Discussion creation, publishing stops with a clear message."}
            </div>
          )}
        </Panel>
      );
    }

    if (step === "review") {
      return (
        <Panel title={lang === "zh" ? "检查发布包" : "Review public package"}>
          <div className="grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
            <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 font-mono text-xs leading-6 text-[#2F2B28] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
              {activePackage.files.map((file) => (
                <div key={file.path}>{file.path}</div>
              ))}
            </div>
            <pre className="max-h-80 overflow-auto rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 text-xs leading-5 text-[#2F2B28] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
              {JSON.stringify(activePackage.manifest, null, 2)}
            </pre>
          </div>
          {activePackage.warnings.length > 0 && (
            <div className="mt-4 grid gap-2">
              {activePackage.warnings.map((warning, index) => (
                <div
                  key={`${warning.kind}-${index}`}
                  className="flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 font-sans text-sm leading-6 text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300"
                >
                  <WarningCircle className="mt-0.5 shrink-0" size={17} weight="bold" />
                  <span>{warning.message}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      );
    }

    return (
      <Panel title={lang === "zh" ? "发布" : "Publish"}>
        <div className="grid gap-4">
          <InfoGrid
            items={[
              [lang === "zh" ? "仓库" : "Repository", `${connection?.login ?? "github-user"}/${repoName}`],
              [lang === "zh" ? "可见性" : "Visibility", visibility],
              [lang === "zh" ? "封面" : "Cover", coverInput.mode],
              [lang === "zh" ? "评论" : "Comments", commentsEnabled ? "on" : "off"],
              [lang === "zh" ? "评分" : "Ratings", ratingsEnabled ? "on" : "off"],
              [lang === "zh" ? "文件数" : "Files", String(activePackage.files.length)],
            ]}
          />
          {visibility === "public" && (
            <label className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 font-sans text-sm leading-6 text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                className="mt-1"
              />
              <span>
                {lang === "zh"
                  ? "I understand this publication may be publicly visible on GitHub."
                  : "I understand this publication may be publicly visible on GitHub."}
              </span>
            </label>
          )}
          {!canAutoPublish && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 font-sans text-sm leading-6 text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">
              {lang === "zh"
                ? "Automatic publishing is not available with the current GitHub permission. You can still download the package and upload it to a repository manually."
                : "Automatic publishing is not available with the current GitHub permission. You can still download the package and upload it to a repository manually."}
            </div>
          )}
        </div>
      </Panel>
    );
  }
}

function Panel({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <section className="rounded-[24px] border border-[#E8DED8] bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <h3 className="font-sans text-lg font-black text-[#2F2B28] dark:text-gray-100">
        {title}
      </h3>
      <div className="mt-4 grid gap-4">{children}</div>
    </section>
  );
}

function Field({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
        {label}
      </span>
      {children}
    </label>
  );
}

function InfoGrid({ items }: { items: Array<[string, string]> }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 dark:border-gray-700 dark:bg-gray-800"
        >
          <div className="font-sans text-xs font-black uppercase tracking-wide text-[#E89B00]">
            {label}
          </div>
          <div className="mt-1 break-words font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
            {value}
          </div>
        </div>
      ))}
    </div>
  );
}

function ToggleCard({
  checked,
  description,
  icon,
  label,
  onChange,
}: {
  checked: boolean;
  description: string;
  icon: ReactNode;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`rounded-[20px] border p-4 text-left font-sans transition-colors ${
        checked
          ? "border-[#FBB929] bg-[#FFF5D6]"
          : "border-[#E8DED8] bg-white hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 font-black text-[#2F2B28] dark:text-gray-100">
          {icon}
          {label}
        </span>
        <span
          className={`h-6 w-11 rounded-full p-1 transition-colors ${
            checked ? "bg-[#FBB929]" : "bg-[#E8DED8] dark:bg-gray-700"
          }`}
        >
          <span
            className={`block h-4 w-4 rounded-full bg-white transition-transform ${
              checked ? "translate-x-5" : ""
            }`}
          />
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-[#7D746D] dark:text-gray-400">
        {description}
      </p>
    </button>
  );
}

function CopyButton({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="rounded-full border border-[#E8DED8] bg-white px-4 py-2 font-sans text-sm font-black text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
    >
      {copied ? "Copied" : label}
    </button>
  );
}
