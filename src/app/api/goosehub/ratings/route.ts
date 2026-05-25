import { NextResponse } from "next/server";
import {
  addGitHubDiscussionComment,
  deleteGitHubDiscussionComment,
  listGitHubDiscussionComments,
} from "@/lib/server/githubDiscussions";
import { readGitHubSession } from "@/lib/server/githubAuth";
import { readJsonBody } from "@/lib/server/requestGuards";
import {
  buildGooseHubRatingBody,
  parseGooseHubRating,
  summarizeGooseHubRatings,
} from "@/lib/services/goosehubRatings";
import type { GooseHubRating, GooseHubRatingValue } from "@/types";

function isRatingValue(value: unknown): value is GooseHubRatingValue {
  return (
    value === 1 || value === 2 || value === 3 || value === 4 || value === 5
  );
}

function isGooseHubRating(value: GooseHubRating | null): value is GooseHubRating {
  return value !== null;
}

export async function GET(request: Request) {
  const session = await readGitHubSession(request);
  if (!session) {
    return NextResponse.json({ error: "GitHub sign-in required." }, { status: 401 });
  }

  const url = new URL(request.url);
  const owner = url.searchParams.get("owner");
  const repo = url.searchParams.get("repo");
  const shareId = url.searchParams.get("shareId");
  const discussionNumber = Number(url.searchParams.get("discussionNumber"));

  if (!owner || !repo || !shareId || !Number.isInteger(discussionNumber)) {
    return NextResponse.json({ error: "Invalid rating discussion." }, { status: 400 });
  }

  const comments = await listGitHubDiscussionComments({
    accessToken: session.accessToken,
    owner,
    repo,
    discussionNumber,
  });
  const ratings = comments
    .map((comment) =>
      parseGooseHubRating({
        bodyText: comment.bodyText,
        commentId: comment.id,
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
        authorLogin: comment.authorLogin,
        url: comment.url,
        viewerCanDelete: comment.viewerCanDelete,
        viewerCanUpdate: comment.viewerCanUpdate,
      })
    )
    .filter(isGooseHubRating);

  return NextResponse.json({
    summary: summarizeGooseHubRatings(ratings, {
      shareId,
      viewerLogin: session.connection.login,
    }),
  });
}

export async function POST(request: Request) {
  const session = await readGitHubSession(request);
  if (!session) {
    return NextResponse.json({ error: "GitHub sign-in required." }, { status: 401 });
  }

  const body = await readJsonBody<{
    discussionId?: string;
    rating?: unknown;
    shareId?: string;
    title?: string;
  }>(request, 4 * 1024);

  if (!body.discussionId || !body.shareId || !isRatingValue(body.rating)) {
    return NextResponse.json({ error: "Invalid rating." }, { status: 400 });
  }

  const comment = await addGitHubDiscussionComment({
    accessToken: session.accessToken,
    discussionId: body.discussionId,
    body: buildGooseHubRatingBody({
      rating: body.rating,
      shareId: body.shareId,
      title: body.title ?? "Goose Book",
    }),
  });

  return NextResponse.json({ comment });
}

export async function DELETE(request: Request) {
  const session = await readGitHubSession(request);
  if (!session) {
    return NextResponse.json({ error: "GitHub sign-in required." }, { status: 401 });
  }

  const body = await readJsonBody<{ commentId?: string }>(request, 2 * 1024);
  if (!body.commentId) {
    return NextResponse.json({ error: "Rating id is required." }, { status: 400 });
  }

  await deleteGitHubDiscussionComment({
    accessToken: session.accessToken,
    commentId: body.commentId,
  });

  return NextResponse.json({ ok: true });
}
