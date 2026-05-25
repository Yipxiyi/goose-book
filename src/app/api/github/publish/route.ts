import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/server/requestGuards";
import { readGitHubSession } from "@/lib/server/githubAuth";
import { publishPackageWithGitHub } from "@/lib/server/githubPublishing";
import type { BookVisibility, PublicationPackage } from "@/types";

const GITHUB_PUBLISH_BODY_LIMIT_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await readGitHubSession(request);
  if (!session) {
    return NextResponse.json(
      {
        error:
          "GitHub connection is missing or expired. Reconnect GitHub or download the package for manual publishing.",
      },
      { status: 401 }
    );
  }

  try {
    const body = await readJsonBody<{
      branch?: string;
      owner?: string;
      package: PublicationPackage;
      repoDescription: string;
      repoName: string;
      targetDirectory?: string;
      useExistingRepo?: boolean;
      visibility: BookVisibility;
      commentsEnabled?: boolean;
      ratingsEnabled?: boolean;
    }>(request, GITHUB_PUBLISH_BODY_LIMIT_BYTES);

    const result = await publishPackageWithGitHub({
      accessToken: session.accessToken,
      branch: body.branch,
      owner: body.owner,
      pkg: body.package,
      repoDescription: body.repoDescription,
      repoName: body.repoName,
      targetDirectory: body.targetDirectory,
      useExistingRepo: body.useExistingRepo,
      visibility: body.visibility,
      commentsEnabled: body.commentsEnabled,
      ratingsEnabled: body.ratingsEnabled,
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "GitHub publishing failed.",
      },
      { status: 400 }
    );
  }
}
