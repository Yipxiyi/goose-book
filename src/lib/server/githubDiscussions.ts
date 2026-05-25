import { createGitHubApiHeaders } from "./githubAuth";
import type { GooseHubComment } from "@/types";

const GITHUB_GRAPHQL_ENDPOINT = "https://api.github.com/graphql";

interface GitHubGraphQLError {
  message: string;
}

interface GitHubDiscussionNode {
  id: string;
  number: number;
  url: string;
}

interface GitHubDiscussionCommentNode {
  id: string;
  body: string;
  bodyHTML: string;
  createdAt: string;
  updatedAt?: string;
  url: string;
  viewerCanDelete: boolean;
  viewerCanUpdate: boolean;
  author?: {
    login: string;
    avatarUrl?: string;
  };
}

export interface CreateGitHubDiscussionInput {
  accessToken: string;
  owner: string;
  repo: string;
  title: string;
  body: string;
  categoryName?: string;
}

export interface GitHubDiscussionIdentity {
  id: string;
  number: number;
  url: string;
}

export function parseGitHubDiscussionUrl(value: string):
  | {
      owner: string;
      repo: string;
      discussionNumber: number;
    }
  | null {
  try {
    const url = new URL(value);
    if (url.hostname !== "github.com") {
      return null;
    }

    const [owner, repo, type, number] = url.pathname.split("/").filter(Boolean);
    const discussionNumber = Number(number);
    if (!owner || !repo || type !== "discussions" || !Number.isInteger(discussionNumber)) {
      return null;
    }

    return { owner, repo, discussionNumber };
  } catch {
    return null;
  }
}

async function requestGitHubGraphQL<T>({
  accessToken,
  query,
  variables,
}: {
  accessToken: string;
  query: string;
  variables: Record<string, unknown>;
}): Promise<T> {
  const response = await fetch(GITHUB_GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      ...createGitHubApiHeaders(accessToken),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    data?: T;
    errors?: GitHubGraphQLError[];
  };

  if (!response.ok || payload.errors?.length || !payload.data) {
    const message =
      payload.errors?.map((error) => error.message).join("; ") ||
      `GitHub GraphQL request failed with ${response.status}.`;
    throw new Error(message);
  }

  return payload.data;
}

export async function createGitHubDiscussion({
  accessToken,
  body,
  categoryName = "Announcements",
  owner,
  repo,
  title,
}: CreateGitHubDiscussionInput): Promise<GitHubDiscussionIdentity> {
  const repositoryData = await requestGitHubGraphQL<{
    repository: {
      id: string;
      discussionCategories: {
        nodes: Array<{ id: string; name: string }>;
      };
    } | null;
  }>({
    accessToken,
    query: `query GooseBookDiscussionRepository($owner: String!, $repo: String!) {
      repository(owner: $owner, name: $repo) {
        id
        discussionCategories(first: 20) {
          nodes { id name }
        }
      }
    }`,
    variables: { owner, repo },
  });

  const repository = repositoryData.repository;
  const category =
    repository?.discussionCategories.nodes.find(
      (node) => node.name.toLowerCase() === categoryName.toLowerCase()
    ) ?? repository?.discussionCategories.nodes[0];

  if (!repository || !category) {
    throw new Error(
      "GitHub Discussions are not enabled for this repository. Enable Discussions in the repository settings, then try again or bind an existing Discussion URL."
    );
  }

  const discussionData = await requestGitHubGraphQL<{
    createDiscussion: {
      discussion: GitHubDiscussionNode;
    };
  }>({
    accessToken,
    query: `mutation GooseBookCreateDiscussion(
      $repositoryId: ID!,
      $categoryId: ID!,
      $title: String!,
      $body: String!
    ) {
      createDiscussion(input: {
        repositoryId: $repositoryId,
        categoryId: $categoryId,
        title: $title,
        body: $body
      }) {
        discussion { id number url }
      }
    }`,
    variables: {
      repositoryId: repository.id,
      categoryId: category.id,
      title,
      body,
    },
  });

  return discussionData.createDiscussion.discussion;
}

export async function addGitHubDiscussionComment({
  accessToken,
  body,
  discussionId,
}: {
  accessToken: string;
  body: string;
  discussionId: string;
}): Promise<GooseHubComment> {
  const data = await requestGitHubGraphQL<{
    addDiscussionComment: {
      comment: GitHubDiscussionCommentNode;
    };
  }>({
    accessToken,
    query: `mutation GooseBookAddDiscussionComment($discussionId: ID!, $body: String!) {
      addDiscussionComment(input: { discussionId: $discussionId, body: $body }) {
        comment {
          id body bodyHTML createdAt updatedAt url viewerCanDelete viewerCanUpdate
          author { login avatarUrl }
        }
      }
    }`,
    variables: { discussionId, body },
  });

  return toGooseHubComment(data.addDiscussionComment.comment);
}

export async function deleteGitHubDiscussionComment({
  accessToken,
  commentId,
}: {
  accessToken: string;
  commentId: string;
}): Promise<void> {
  await requestGitHubGraphQL<{
    deleteDiscussionComment: {
      clientMutationId?: string;
    };
  }>({
    accessToken,
    query: `mutation GooseBookDeleteDiscussionComment($commentId: ID!) {
      deleteDiscussionComment(input: { id: $commentId }) {
        clientMutationId
      }
    }`,
    variables: { commentId },
  });
}

export async function listGitHubDiscussionComments({
  accessToken,
  discussionNumber,
  owner,
  repo,
}: {
  accessToken: string;
  discussionNumber: number;
  owner: string;
  repo: string;
}): Promise<GooseHubComment[]> {
  const data = await requestGitHubGraphQL<{
    repository: {
      discussion: {
        comments: {
          nodes: GitHubDiscussionCommentNode[];
        };
      } | null;
    } | null;
  }>({
    accessToken,
    query: `query GooseBookDiscussionComments(
      $owner: String!,
      $repo: String!,
      $number: Int!
    ) {
      repository(owner: $owner, name: $repo) {
        discussion(number: $number) {
          comments(first: 100) {
            nodes {
              id body bodyHTML createdAt updatedAt url viewerCanDelete viewerCanUpdate
              author { login avatarUrl }
            }
          }
        }
      }
    }`,
    variables: { owner, repo, number: discussionNumber },
  });

  return (
    data.repository?.discussion?.comments.nodes.map(toGooseHubComment) ?? []
  );
}

function toGooseHubComment(node: GitHubDiscussionCommentNode): GooseHubComment {
  return {
    id: node.id,
    authorLogin: node.author?.login ?? "unknown",
    authorAvatarUrl: node.author?.avatarUrl,
    bodyHtml: node.bodyHTML,
    bodyText: node.body,
    createdAt: node.createdAt,
    updatedAt: node.updatedAt,
    url: node.url,
    viewerCanDelete: node.viewerCanDelete,
    viewerCanUpdate: node.viewerCanUpdate,
  };
}
