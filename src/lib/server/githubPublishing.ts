import { createGitHubApiHeaders } from "./githubAuth";
import { buildGitHubRepoNameConflictFallback } from "@/lib/services/publicationPackage";
import type {
  BookVisibility,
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
}

function encodeContent(content: string): string {
  return Buffer.from(content, "utf8").toString("base64");
}

function joinGitHubPath(directory: string | undefined, path: string): string {
  const cleanDirectory = directory?.replace(/^\/+|\/+$/g, "");
  return cleanDirectory ? `${cleanDirectory}/${path}` : path;
}

function rawUrl(owner: string, repo: string, branch: string, path: string): string {
  return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
}

async function createRepository({
  accessToken,
  repoDescription,
  repoName,
  visibility,
}: {
  accessToken: string;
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
        content: encodeContent(file.content),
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
}: PublishPackageWithGitHubInput): Promise<PublishToGitHubResult> {
  const repository = useExistingRepo
    ? await getRepository({
        accessToken,
        owner: owner ?? pkg.manifest.author.githubLogin ?? "",
        repoName,
      })
    : await createRepositoryWithConflictFallback({
        accessToken,
        pkg,
        repoDescription,
        repoName,
        visibility,
      });

  const resolvedOwner = repository.owner.login;
  const resolvedBranch = branch ?? repository.default_branch ?? pkg.branch;
  let commitSha: string | undefined;

  for (const file of pkg.files) {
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
  };
}

async function createRepositoryWithConflictFallback({
  accessToken,
  pkg,
  repoDescription,
  repoName,
  visibility,
}: {
  accessToken: string;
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
