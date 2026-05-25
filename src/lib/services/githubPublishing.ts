import type {
  BookVisibility,
  GitHubPublicationRecord,
  PublishToGitHubInput,
  PublishToGitHubResult,
} from "@/types";

export interface BuildGitHubPublicationRecordInput {
  result: PublishToGitHubResult;
  title: string;
  visibility: BookVisibility;
  localStoryId?: string;
  localBookProjectId?: string;
}

export function buildGitHubPublicationRecord({
  localBookProjectId,
  localStoryId,
  result,
  title,
  visibility,
}: BuildGitHubPublicationRecordInput): GitHubPublicationRecord {
  return {
    id: result.shareId,
    localStoryId,
    localBookProjectId,
    shareId: result.shareId,
    title,
    visibility,
    githubOwner: result.githubOwner,
    githubRepo: result.githubRepo,
    githubBranch: result.githubBranch,
    repoUrl: result.repoUrl,
    rawManifestUrl: result.rawManifestUrl,
    rawBookUrl: result.rawBookUrl,
    commitSha: result.commitSha,
    publishedAt: result.publishedAt,
    updatedAt: result.publishedAt,
    status: "published",
    cover: result.cover,
    comments: result.comments,
    ratings: result.ratings,
  };
}

export async function publishToGitHub(
  input: PublishToGitHubInput
): Promise<PublishToGitHubResult> {
  const response = await fetch("/api/github/publish", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      branch: input.branch,
      owner: input.owner,
      package: input.package,
      repoDescription: input.repoDescription,
      repoName: input.repoName,
      targetDirectory: input.targetDirectory,
      useExistingRepo: input.useExistingRepo,
      visibility: input.visibility,
      commentsEnabled: input.commentsEnabled,
      ratingsEnabled: input.ratingsEnabled,
    }),
  });
  const payload = (await response.json().catch(() => ({}))) as
    | PublishToGitHubResult
    | { error?: string };

  if (!response.ok) {
    throw new Error(
      "error" in payload && payload.error
        ? payload.error
        : "GitHub publishing failed."
    );
  }

  return payload as PublishToGitHubResult;
}
