import { createGitHubApiHeaders } from "./githubAuth";
import { createGitHubDiscussion } from "./githubDiscussions";
import { buildGitHubRepoNameConflictFallback } from "@/lib/services/publicationPackage";
import type {
  BookVisibility,
  GooseHubCommentsConfig,
  GooseHubRatingsConfig,
  PublicationPackage,
  PublicationPackageFile,
  PublishToGitHubResult,
} from "@/types";

interface GitHubRepository {
  name: string;
  owner: {
    login: string;
  };
  html_url: string;
  default_branch?: string;
}

interface GitHubContentResponse {
  content?: {
    sha?: string;
  };
  commit?: {
    sha?: string;
  };
}

class GitHubRepositoryCreateError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

export interface PublishPackageWithGitHubInput {
  accessToken: string;
  owner?: string;
  pkg: PublicationPackage;
  repoDescription: string;
  repoName: string;
  targetDirectory?: string;
  useExistingRepo?: boolean;
  visibility: BookVisibility;
  branch?: string;
  commentsEnabled?: boolean;
  ratingsEnabled?: boolean;
}

function encodeContent(file: PublicationPackageFile): string {
  if (file.encoding === "base64") {
    return file.content;
  }

  return Buffer.from(file.content, "utf8").toString("base64");
}

function joinGitHubPath(directory: string | undefined, path: string): string {
  const cleanDirectory = directory?.replace(/^\/+|\/+$/g, "");
  return cleanDirectory ? `${cleanDirectory}/${path}` : path;
}

function rawUrl(owner: string, repo: string, branch: string, path: string): string {
  return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
}

function updateJsonFile(
  file: PublicationPackageFile,
  update: (value: Record<string, unknown>) => Record<string, unknown>
): PublicationPackageFile {
  const value = JSON.parse(file.content) as Record<string, unknown>;
  return {
    ...file,
    content: `${JSON.stringify(update(value), null, 2)}\n`,
  };
}

function applyInteractionConfigsToPackageFiles({
  comments,
  files,
  ratings,
}: {
  comments?: GooseHubCommentsConfig;
  files: PublicationPackageFile[];
  ratings?: GooseHubRatingsConfig;
}): PublicationPackageFile[] {
  if (!comments && !ratings) {
    return files;
  }

  return files.map((file) => {
    if (file.path !== "metadata.json") {
      return file;
    }

    return updateJsonFile(file, (metadata) => ({
      ...metadata,
      comments: comments ?? metadata.comments,
      ratings: ratings ?? metadata.ratings,
      updatedAt: new Date().toISOString(),
    }));
  });
}

async function createInteractionConfigs({
  accessToken,
  commentsEnabled,
  owner,
  pkg,
  ratingsEnabled,
  repo,
}: {
  accessToken: string;
  commentsEnabled?: boolean;
  owner: string;
  pkg: PublicationPackage;
  ratingsEnabled?: boolean;
  repo: string;
}): Promise<{
  comments?: GooseHubCommentsConfig;
  ratings?: GooseHubRatingsConfig;
}> {
  const now = new Date().toISOString();
  const base = {
    provider: "github-discussions" as const,
    repoOwner: owner,
    repoName: repo,
    createdAt: now,
    updatedAt: now,
  };
  const commentsDiscussion = commentsEnabled
    ? await createGitHubDiscussion({
        accessToken,
        owner,
        repo,
        title: `Comments for ${pkg.manifest.title}`,
        body:
          "Reader comments for this Goose Book publication. Comments are managed from Goose Book and stored in this GitHub Discussion.",
      })
    : undefined;
  const ratingsDiscussion = ratingsEnabled
    ? await createGitHubDiscussion({
        accessToken,
        owner,
        repo,
        title: `Ratings for ${pkg.manifest.title}`,
        body:
          "Rating records for this Goose Book publication. Goose Book reads structured rating markers from this Discussion.",
      })
    : undefined;

  return {
    comments: commentsDiscussion
      ? {
          ...base,
          enabled: true,
          discussionId: commentsDiscussion.id,
          discussionNumber: commentsDiscussion.number,
          discussionUrl: commentsDiscussion.url,
        }
      : undefined,
    ratings: ratingsDiscussion
      ? {
          ...base,
          enabled: true,
          discussionId: ratingsDiscussion.id,
          discussionNumber: ratingsDiscussion.number,
          discussionUrl: ratingsDiscussion.url,
          ratingScale: 5,
        }
      : undefined,
  };
}

async function createRepository({
  accessToken,
  enableDiscussions,
  repoDescription,
  repoName,
  visibility,
}: {
  accessToken: string;
  enableDiscussions?: boolean;
  repoDescription: string;
  repoName: string;
  visibility: BookVisibility;
}): Promise<GitHubRepository> {
  const response = await fetch("https://api.github.com/user/repos", {
    method: "POST",
    headers: {
      ...createGitHubApiHeaders(accessToken),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: repoName,
      description: repoDescription || "Published with Goose Book",
      private: visibility === "private",
      auto_init: true,
      has_issues: true,
      has_discussions: Boolean(enableDiscussions),
      has_projects: false,
      has_wiki: false,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new GitHubRepositoryCreateError(
      `GitHub repository creation failed: ${text}`,
      response.status
    );
  }

  return (await response.json()) as GitHubRepository;
}

async function getRepository({
  accessToken,
  owner,
  repoName,
}: {
  accessToken: string;
  owner: string;
  repoName: string;
}): Promise<GitHubRepository> {
  const response = await fetch(`https://api.github.com/repos/${owner}/${repoName}`, {
    headers: createGitHubApiHeaders(accessToken),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub repository lookup failed: ${text}`);
  }

  return (await response.json()) as GitHubRepository;
}

async function getExistingFileSha({
  accessToken,
  branch,
  owner,
  path,
  repo,
}: {
  accessToken: string;
  branch: string;
  owner: string;
  path: string;
  repo: string;
}): Promise<string | undefined> {
  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(
      path
    ).replace(/%2F/g, "/")}?ref=${encodeURIComponent(branch)}`,
    {
      headers: createGitHubApiHeaders(accessToken),
    }
  );

  if (response.status === 404) {
    return undefined;
  }

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub file lookup failed for ${path}: ${text}`);
  }

  const payload = (await response.json()) as { sha?: string };
  return payload.sha;
}

async function uploadFile({
  accessToken,
  branch,
  file,
  owner,
  path,
  repo,
}: {
  accessToken: string;
  branch: string;
  file: PublicationPackageFile;
  owner: string;
  path: string;
  repo: string;
}): Promise<string | undefined> {
  const sha = await getExistingFileSha({
    accessToken,
    branch,
    owner,
    path,
    repo,
  });
  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(
      path
    ).replace(/%2F/g, "/")}`,
    {
      method: "PUT",
      headers: {
        ...createGitHubApiHeaders(accessToken),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        branch,
        content: encodeContent(file),
        message: `Publish Goose Book: ${file.path}`,
        sha,
      }),
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub file upload failed for ${path}: ${text}`);
  }

  const payload = (await response.json()) as GitHubContentResponse;
  return payload.commit?.sha;
}

export async function publishPackageWithGitHub({
  accessToken,
  branch,
  owner,
  pkg,
  repoDescription,
  repoName,
  targetDirectory,
  useExistingRepo,
  visibility,
  commentsEnabled,
  ratingsEnabled,
}: PublishPackageWithGitHubInput): Promise<PublishToGitHubResult> {
  const repository = useExistingRepo
    ? await getRepository({
        accessToken,
        owner: owner ?? pkg.manifest.author.githubLogin ?? "",
        repoName,
      })
    : await createRepositoryWithConflictFallback({
        accessToken,
        enableDiscussions: Boolean(commentsEnabled || ratingsEnabled),
        pkg,
        repoDescription,
        repoName,
        visibility,
      });

  const resolvedOwner = repository.owner.login;
  const resolvedBranch = branch ?? repository.default_branch ?? pkg.branch;
  const interactions = await createInteractionConfigs({
    accessToken,
    commentsEnabled,
    owner: resolvedOwner,
    pkg,
    ratingsEnabled,
    repo: repository.name,
  });
  const files = applyInteractionConfigsToPackageFiles({
    files: pkg.files,
    comments: interactions.comments,
    ratings: interactions.ratings,
  });
  let commitSha: string | undefined;

  for (const file of files) {
    commitSha = await uploadFile({
      accessToken,
      branch: resolvedBranch,
      file,
      owner: resolvedOwner,
      path: joinGitHubPath(targetDirectory, file.path),
      repo: repository.name,
    });
  }

  const manifestPath = joinGitHubPath(targetDirectory, "goose-book.json");
  const bookPath = joinGitHubPath(targetDirectory, "book.md");

  return {
    shareId: pkg.shareId,
    repoUrl: repository.html_url,
    rawManifestUrl: rawUrl(
      resolvedOwner,
      repository.name,
      resolvedBranch,
      manifestPath
    ),
    rawBookUrl: rawUrl(resolvedOwner, repository.name, resolvedBranch, bookPath),
    commitSha,
    publishedAt: new Date().toISOString(),
    githubOwner: resolvedOwner,
    githubRepo: repository.name,
    githubBranch: resolvedBranch,
    cover: pkg.metadata.cover,
    comments: interactions.comments ?? pkg.metadata.comments,
    ratings: interactions.ratings ?? pkg.metadata.ratings,
  };
}

async function createRepositoryWithConflictFallback({
  accessToken,
  enableDiscussions,
  pkg,
  repoDescription,
  repoName,
  visibility,
}: {
  accessToken: string;
  enableDiscussions?: boolean;
  pkg: PublicationPackage;
  repoDescription: string;
  repoName: string;
  visibility: BookVisibility;
}): Promise<GitHubRepository> {
  const names = [
    repoName,
    buildGitHubRepoNameConflictFallback(repoName, pkg.shareId),
  ];
  let lastError: unknown;

  for (const name of names) {
    try {
      return await createRepository({
        accessToken,
        enableDiscussions,
        repoDescription,
        repoName: name,
        visibility,
      });
    } catch (error) {
      lastError = error;
      if (
        !(
          error instanceof GitHubRepositoryCreateError &&
          error.status === 422
        )
      ) {
        throw error;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("GitHub repository creation failed.");
}
