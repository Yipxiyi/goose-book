"use client";

import { useEffect, useState } from "react";
import { ChatCircleText, GithubLogo, Star, Trash } from "@phosphor-icons/react";
import { startGitHubConnection } from "@/lib/services";
import type {
  GooseHubComment,
  GooseHubCommentsConfig,
  GooseHubRatingSummary,
  GooseHubRatingsConfig,
  GooseHubRatingValue,
} from "@/types";

interface PublicInteractionPanelProps {
  className?: string;
  comments?: GooseHubCommentsConfig;
  lang: "zh" | "en";
  ratings?: GooseHubRatingsConfig;
  shareId: string;
  title: string;
}

export function PublicInteractionPanel({
  className = "",
  comments,
  lang,
  ratings,
  shareId,
  title,
}: PublicInteractionPanelProps) {
  const [commentItems, setCommentItems] = useState<GooseHubComment[]>([]);
  const [ratingSummary, setRatingSummary] = useState<GooseHubRatingSummary | null>(
    null
  );
  const [commentText, setCommentText] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);

  const labels =
    lang === "zh"
      ? {
          comments: "读者评论",
          disabledComments: "作者已关闭评论。",
          disabledRatings: "作者已关闭评分。",
          loginComments: "Sign in with GitHub to join the discussion.",
          loginRatings: "Sign in with GitHub to rate this book.",
          placeholder: "写下你的评论...",
          post: "发布评论",
          ratings: "读者评分",
          removeRating: "删除我的评分",
        }
      : {
          comments: "Reader comments",
          disabledComments: "The author has turned off comments for this book.",
          disabledRatings: "The author has turned off ratings for this book.",
          loginComments: "Sign in with GitHub to join the discussion.",
          loginRatings: "Sign in with GitHub to rate this book.",
          placeholder: "Write a comment...",
          post: "Post comment",
          ratings: "Reader ratings",
          removeRating: "Remove my rating",
        };

  const loadInteractions = async () => {
    setLoading(true);
    setMessage("");
    try {
      if (comments?.enabled) {
        const response = await fetch(
          `/api/goosehub/comments?owner=${encodeURIComponent(
            comments.repoOwner
          )}&repo=${encodeURIComponent(
            comments.repoName
          )}&discussionNumber=${comments.discussionNumber}`
        );
        if (response.status === 401) {
          setNeedsLogin(true);
        } else if (response.ok) {
          const payload = (await response.json()) as {
            comments: GooseHubComment[];
          };
          setCommentItems(payload.comments);
        }
      }

      if (ratings?.enabled) {
        const response = await fetch(
          `/api/goosehub/ratings?owner=${encodeURIComponent(
            ratings.repoOwner
          )}&repo=${encodeURIComponent(
            ratings.repoName
          )}&discussionNumber=${ratings.discussionNumber}&shareId=${encodeURIComponent(
            shareId
          )}`
        );
        if (response.status === 401) {
          setNeedsLogin(true);
        } else if (response.ok) {
          const payload = (await response.json()) as {
            summary: GooseHubRatingSummary;
          };
          setRatingSummary(payload.summary);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadInteractions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comments?.discussionNumber, ratings?.discussionNumber, shareId]);

  const postComment = async () => {
    if (!comments?.enabled || !commentText.trim()) {
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/goosehub/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          discussionId: comments.discussionId,
          text: commentText,
        }),
      });
      if (response.status === 401) {
        setNeedsLogin(true);
        return;
      }
      const payload = (await response.json()) as {
        comment?: GooseHubComment;
        error?: string;
      };
      if (!response.ok || !payload.comment) {
        throw new Error(payload.error ?? "Comment failed.");
      }
      setCommentItems((items) => [payload.comment!, ...items]);
      setCommentText("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Comment failed.");
    } finally {
      setLoading(false);
    }
  };

  const submitRating = async (rating: GooseHubRatingValue) => {
    if (!ratings?.enabled) {
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/goosehub/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          discussionId: ratings.discussionId,
          rating,
          shareId,
          title,
        }),
      });
      if (response.status === 401) {
        setNeedsLogin(true);
        return;
      }
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(payload.error ?? "Rating failed.");
      }
      await loadInteractions();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Rating failed.");
    } finally {
      setLoading(false);
    }
  };

  const deleteComment = async (commentId: string) => {
    setLoading(true);
    try {
      const response = await fetch("/api/goosehub/comments", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId }),
      });
      if (response.ok) {
        setCommentItems((items) => items.filter((item) => item.id !== commentId));
      }
    } finally {
      setLoading(false);
    }
  };

  const removeRating = async () => {
    if (!ratingSummary?.viewerRating) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/goosehub/ratings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId: ratingSummary.viewerRating.commentId }),
      });
      if (response.ok) {
        await loadInteractions();
      }
    } finally {
      setLoading(false);
    }
  };

  if (!comments?.enabled && !ratings?.enabled) {
    return null;
  }

  return (
    <section
      className={`grid gap-5 rounded-[24px] border border-[#E8DED8] bg-white p-5 dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      {needsLogin && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 font-sans text-sm leading-6 text-[#7D746D] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {comments?.enabled ? labels.loginComments : labels.loginRatings}{" "}
            {lang === "zh"
              ? "内容保存在作者的 GitHub Discussion。"
              : "Content is stored in the author's GitHub Discussion."}
          </span>
          <button
            type="button"
            onClick={startGitHubConnection}
            className="inline-flex w-fit items-center gap-2 rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28]"
          >
            <GithubLogo size={16} weight="bold" />
            GitHub
          </button>
        </div>
      )}

      {ratings && (
        <div>
          <div className="flex items-center gap-2 font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
            <Star size={17} weight="bold" />
            {labels.ratings}
          </div>
          {ratings.enabled ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => void submitRating(value as GooseHubRatingValue)}
                  disabled={loading}
                  className="rounded-full border border-[#E8DED8] bg-[#F6F1EE] px-3 py-2 font-sans text-sm font-black text-[#2F2B28] hover:border-[#FBB929] disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                >
                  {value}★
                </button>
              ))}
              {ratingSummary && ratingSummary.count > 0 && (
                <span className="font-sans text-sm font-bold text-[#7D746D] dark:text-gray-300">
                  {ratingSummary.average.toFixed(1)} / 5 · {ratingSummary.count}
                </span>
              )}
              {ratingSummary?.viewerRating && (
                <button
                  type="button"
                  onClick={() => void removeRating()}
                  className="rounded-full border border-[#E8DED8] px-3 py-2 font-sans text-sm font-black text-[#7D746D] hover:border-[#FBB929] dark:border-gray-700 dark:text-gray-300"
                >
                  {labels.removeRating}
                </button>
              )}
            </div>
          ) : (
            <p className="mt-3 font-sans text-sm text-[#7D746D] dark:text-gray-300">
              {labels.disabledRatings}
            </p>
          )}
        </div>
      )}

      {comments && (
        <div>
          <div className="flex items-center gap-2 font-sans text-sm font-black uppercase tracking-[0.16em] text-[#E89B00]">
            <ChatCircleText size={17} weight="bold" />
            {labels.comments}
          </div>
          {comments.enabled ? (
            <div className="mt-3 grid gap-3">
              <textarea
                value={commentText}
                onChange={(event) => setCommentText(event.target.value.slice(0, 2000))}
                placeholder={labels.placeholder}
                className="h-28 resize-none rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] px-4 py-3 font-sans text-sm leading-6 text-[#2F2B28] outline-none focus:border-[#FBB929] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              />
              <button
                type="button"
                onClick={() => void postComment()}
                disabled={loading || !commentText.trim()}
                className="w-fit rounded-full bg-[#FBB929] px-4 py-2 font-sans text-sm font-black text-[#2F2B28] disabled:opacity-50"
              >
                {labels.post}
              </button>
              {commentItems.map((comment) => (
                <article
                  key={comment.id}
                  className="rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-sans text-sm font-black text-[#2F2B28] dark:text-gray-100">
                      @{comment.authorLogin}
                    </div>
                    {comment.viewerCanDelete && (
                      <button
                        type="button"
                        onClick={() => void deleteComment(comment.id)}
                        className="text-[#7D746D] hover:text-red-700 dark:text-gray-400"
                        aria-label="Delete comment"
                      >
                        <Trash size={16} weight="bold" />
                      </button>
                    )}
                  </div>
                  <p className="mt-2 whitespace-pre-wrap font-sans text-sm leading-6 text-[#5F5751] dark:text-gray-300">
                    {comment.bodyText}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-3 font-sans text-sm text-[#7D746D] dark:text-gray-300">
              {labels.disabledComments}
            </p>
          )}
        </div>
      )}

      {message && (
        <div className="font-sans text-sm font-bold text-amber-700 dark:text-amber-300">
          {message}
        </div>
      )}
    </section>
  );
}
