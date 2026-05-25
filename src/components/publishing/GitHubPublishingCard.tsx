"use client";

import { useEffect, useState } from "react";
import {
  ArrowSquareOut,
  ChatCircleText,
  GithubLogo,
  PlugsConnected,
  Star,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  disconnectGitHubConnection,
  getGitHubConnectionSnapshot,
  startGitHubConnection,
  testGitHubConnection,
} from "@/lib/services";
import {
  getGitHubConnection,
  getPublications,
  savePublicationRecord,
} from "@/lib/storage";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";
import type { GitHubConnection, GitHubPublicationRecord } from "@/types";

export function GitHubPublishingCard() {
  const lang = usePreferencesStore((state) => state.preferences.uiLanguage);
  const [connection, setConnection] = useState<GitHubConnection | null>(null);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [publications, setPublications] = useState<GitHubPublicationRecord[]>([]);

  useEffect(() => {
    let disposed = false;

    void getGitHubConnection()
      .then((localConnection) => {
        if (!disposed && localConnection) {
          setConnection(localConnection);
        }
      })
      .catch(() => undefined);

    void getPublications()
      .then((records) => {
        if (!disposed) {
          setPublications(records);
        }
      })
      .catch(() => undefined);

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
        }
      })
      .finally(() => {
        if (!disposed) {
          setLoading(false);
        }
      });

    return () => {
      disposed = true;
    };
  }, []);

  const handleDisconnect = async () => {
    setLoading(true);
    try {
      await disconnectGitHubConnection();
      setConnection(null);
      setMessage(lang === "zh" ? "GitHub 连接已断开。" : "GitHub disconnected.");
    } finally {
      setLoading(false);
    }
  };

  const handleTest = async () => {
    setLoading(true);
    try {
      const nextConnection = await testGitHubConnection();
      setConnection(nextConnection);
      setMessage(
        lang === "zh"
          ? "GitHub 发布权限可用。"
          : "GitHub publishing permission is ready."
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : lang === "zh"
          ? "GitHub 权限检查失败。"
          : "GitHub permission test failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const statusLabel = connection?.status ?? (configured ? "expired" : "error");
  const statusText =
    lang === "zh"
      ? {
          ready: "Ready",
          "missing-permission": "权限不足",
          expired: "需要重新连接",
          error: "未配置",
        }[statusLabel]
      : {
          ready: "Ready",
          "missing-permission": "Missing permission",
          expired: "Reconnect needed",
          error: "Unavailable",
        }[statusLabel];

  return (
    <section className="rounded-[28px] border border-[#E8DED8] bg-white p-6 shadow-[0_18px_48px_rgba(47,43,40,0.08)] dark:border-gray-800 dark:bg-gray-900 sm:p-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-sans text-sm font-black uppercase tracking-wide text-[#E89B00]">
            <GithubLogo size={18} weight="bold" />
            GitHub Publishing
          </p>
          <h2 className="mt-2 font-sans text-2xl font-black text-[#2F2B28] dark:text-gray-100">
            {connection
              ? lang === "zh"
                ? "发布到你拥有的仓库"
                : "Publish into repositories you own"
              : lang === "zh"
              ? "连接 GitHub 发布图书"
              : "Connect GitHub to publish books"}
          </h2>
          <p className="mt-3 max-w-2xl font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
            {lang === "zh"
              ? "Goose Book 只使用这个连接来创建或更新你账号下的图书仓库；正文保存在 GitHub，不进入 Supabase。"
              : "Goose Book only uses this connection to create or update book repositories under your account. Book bodies live on GitHub, not in Supabase."}
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#F6F1EE] px-3 py-1 text-xs font-sans font-black text-[#2F2B28] dark:bg-gray-800 dark:text-gray-100">
          {statusLabel === "ready" ? (
            <PlugsConnected size={14} weight="bold" />
          ) : (
            <WarningCircle size={14} weight="bold" />
          )}
          {statusText}
        </span>
      </div>

      <div className="mt-5 rounded-[22px] border border-[#E8DED8] bg-[#F6F1EE] p-4 dark:border-gray-700 dark:bg-gray-800">
        {connection ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div
                className="h-14 w-14 rounded-2xl border border-white bg-[#FFF5D6] bg-cover bg-center"
                style={
                  connection.avatarUrl
                    ? { backgroundImage: `url(${connection.avatarUrl})` }
                    : undefined
                }
              />
              <div>
                <div className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                  @{connection.login}
                </div>
                <a
                  href={connection.htmlUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 font-sans text-xs font-bold text-[#7D746D] underline-offset-4 hover:underline dark:text-gray-400"
                >
                  github.com/{connection.login}
                  <ArrowSquareOut size={12} weight="bold" />
                </a>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleTest}
                disabled={loading}
                className="rounded-full border border-[#E8DED8] bg-white px-4 py-2 font-sans text-sm font-black text-[#2F2B28] hover:border-[#FBB929] disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              >
                {lang === "zh" ? "测试权限" : "Test permission"}
              </button>
              <button
                type="button"
                onClick={startGitHubConnection}
                className="rounded-full border border-[#E8DED8] bg-white px-4 py-2 font-sans text-sm font-black text-[#2F2B28] hover:border-[#FBB929] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              >
                {lang === "zh" ? "管理连接" : "Manage connection"}
              </button>
              <button
                type="button"
                onClick={() => void handleDisconnect()}
                disabled={loading}
                className="rounded-full border border-red-200 bg-white px-4 py-2 font-sans text-sm font-black text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800/30 dark:bg-gray-900 dark:text-red-300"
              >
                {lang === "zh" ? "断开" : "Disconnect"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
              {configured
                ? lang === "zh"
                  ? "连接 GitHub 后可以一键把图书发布到你拥有的仓库。"
                  : "Connect GitHub to publish books into repositories you own."
                : lang === "zh"
                ? "当前部署还没有配置 GitHub App。自动发布不可用，但发布包下载仍可使用。"
                : "This deployment has no GitHub App configured. Automatic publishing is unavailable, but package download still works."}
            </div>
            <button
              type="button"
              onClick={startGitHubConnection}
              disabled={!configured || loading}
              className="rounded-full bg-[#FBB929] px-5 py-2.5 font-sans text-sm font-black text-[#2F2B28] hover:bg-[#E89B00] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {lang === "zh" ? "连接 GitHub" : "Connect GitHub"}
            </button>
          </div>
        )}
      </div>

      {message && (
        <div className="mt-3 font-sans text-xs font-bold text-[#7D746D] dark:text-gray-400">
          {message}
        </div>
      )}

      <div className="mt-6 border-t border-[#E8DED8] pt-5 dark:border-gray-800">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-sans text-lg font-black text-[#2F2B28] dark:text-gray-100">
              {lang === "zh" ? "我的发布" : "My Publications"}
            </h3>
            <p className="mt-1 font-sans text-sm leading-6 text-[#7D746D] dark:text-gray-300">
              {lang === "zh"
                ? "管理本地记录里的 GitHub 图书、互动状态与仓库入口。"
                : "Manage local GitHub book records, interaction status, and repository links."}
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3">
          {publications.length === 0 ? (
            <div className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm leading-6 text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
              {lang === "zh"
                ? "还没有 GitHub 发布记录。"
                : "No GitHub publication records yet."}
            </div>
          ) : (
            publications.map((record) => (
              <PublicationRow
                key={record.id}
                lang={lang}
                onChange={(nextRecord) => {
                  setPublications((items) =>
                    items.map((item) =>
                      item.id === nextRecord.id ? nextRecord : item
                    )
                  );
                }}
                record={record}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}

function PublicationRow({
  lang,
  onChange,
  record,
}: {
  lang: "zh" | "en";
  onChange: (record: GitHubPublicationRecord) => void;
  record: GitHubPublicationRecord;
}) {
  const toggleComments = async () => {
    if (!record.comments) {
      return;
    }
    const nextRecord = {
      ...record,
      comments: {
        ...record.comments,
        enabled: !record.comments.enabled,
        updatedAt: new Date().toISOString(),
      },
      updatedAt: new Date().toISOString(),
    };
    await savePublicationRecord(nextRecord);
    onChange(nextRecord);
  };
  const toggleRatings = async () => {
    if (!record.ratings) {
      return;
    }
    const nextRecord = {
      ...record,
      ratings: {
        ...record.ratings,
        enabled: !record.ratings.enabled,
        updatedAt: new Date().toISOString(),
      },
      updatedAt: new Date().toISOString(),
    };
    await savePublicationRecord(nextRecord);
    onChange(nextRecord);
  };

  return (
    <article className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 dark:border-gray-700 dark:bg-gray-800">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h4 className="line-clamp-1 font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
            {record.title}
          </h4>
          <div className="mt-1 font-sans text-xs font-bold text-[#7D746D] dark:text-gray-400">
            {record.githubOwner}/{record.githubRepo} · {record.visibility}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {record.comments && (
              <button
                type="button"
                onClick={() => void toggleComments()}
                className="inline-flex items-center gap-1 rounded-full border border-[#E8DED8] bg-white px-3 py-1.5 font-sans text-xs font-black text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              >
                <ChatCircleText size={14} weight="bold" />
                {lang === "zh" ? "评论" : "Comments"}:{" "}
                {record.comments.enabled ? "on" : "off"}
              </button>
            )}
            {record.ratings && (
              <button
                type="button"
                onClick={() => void toggleRatings()}
                className="inline-flex items-center gap-1 rounded-full border border-[#E8DED8] bg-white px-3 py-1.5 font-sans text-xs font-black text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              >
                <Star size={14} weight="bold" />
                {lang === "zh" ? "评分" : "Ratings"}:{" "}
                {record.ratings.enabled ? "on" : "off"}
              </button>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <a
            href={record.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 font-sans text-xs font-black text-[#2F2B28] dark:bg-gray-900 dark:text-gray-100"
          >
            Repo
            <ArrowSquareOut size={12} weight="bold" />
          </a>
          <a
            href={record.rawManifestUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 font-sans text-xs font-black text-[#2F2B28] dark:bg-gray-900 dark:text-gray-100"
          >
            Manifest
            <ArrowSquareOut size={12} weight="bold" />
          </a>
        </div>
      </div>
    </article>
  );
}
