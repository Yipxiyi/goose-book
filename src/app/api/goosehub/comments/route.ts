import { NextResponse } from "next/server";
import {
  addGitHubDiscussionComment,
  deleteGitHubDiscussionComment,
  listGitHubDiscussionComments,
} from "@/lib/server/githubDiscussions";
import { readGitHubSession } from "@/lib/server/githubAuth";
import { readJsonBody } from "@/lib/server/requestGuards";

const COMMENT_LIMIT = 2000;

export async function GET(request: Request) {
  const session = await readGitHubSession(request);
  if (!session) {
    return NextResponse.json({ error: "GitHub sign-in required." }, { status: 401 });
  }

  const url = new URL(request.url);
  const owner = url.searchParams.get("owner");
  const repo = url.searchParams.get("repo");
  const discussionNumber = Number(url.searchParams.get("discussionNumber"));

  if (!owner || !repo || !Number.isInteger(discussionNumber)) {
    return NextResponse.json({ error: "Invalid comment discussion." }, { status: 400 });
  }

  const comments = await listGitHubDiscussionComments({
    accessToken: session.accessToken,
    owner,
    repo,
    discussionNumber,
  });

  return NextResponse.json({
    comments: comments.filter(
      (comment) => !comment.bodyText.includes("<!-- goose-book-rating")
    ),
    viewerLogin: session.connection.login,
  });
}

export async function POST(request: Request) {
  const session = await readGitHubSession(request);
  if (!session) {
    return NextResponse.json({ error: "GitHub sign-in required." }, { status: 401 });
  }

  const body = await readJsonBody<{
    discussionId?: string;
    text?: string;
  }>(request, 8 * 1024);
  const text = body.text?.trim() ?? "";

  if (!body.discussionId || !text || text.length > COMMENT_LIMIT) {
    return NextResponse.json(
      { error: "Comments must be 1-2000 characters." },
      { status: 400 }
    );
  }

  const comment = await addGitHubDiscussionComment({
    accessToken: session.accessToken,
    discussionId: body.discussionId,
    body: text,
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
    return NextResponse.json({ error: "Comment id is required." }, { status: 400 });
  }

  await deleteGitHubDiscussionComment({
    accessToken: session.accessToken,
    commentId: body.commentId,
  });

  return NextResponse.json({ ok: true });
}
