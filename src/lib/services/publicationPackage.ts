import { v4 as uuid } from "uuid";
import { APP_VERSION } from "@/constants/appRuntime";
import { parseChaptersFromLayer } from "@/lib/markdown/chapterParser";
import { createStoryFromBookProject } from "./writingPipeline";
import { validatePublicationSafety } from "./publicationSafety";
import type {
  BookProject,
  BookVisibility,
  PublicationAuthor,
  PublicationCoverInput,
  PublicationLicense,
  PublicationManifest,
  PublicationMetadata,
  PublicationPackage,
  PublicationPackageFile,
  RemixPermission,
  Story,
  StoryChapter,
} from "@/types";

const DEFAULT_BRANCH = "main";

export interface BuildPublicationPackageInput {
  source: {
    story?: Story;
    bookProject?: BookProject;
  };
  visibility: BookVisibility;
  repoOwner: string;
  repoName: string;
  author: PublicationAuthor;
  branch?: string;
  appVersion?: string;
  publishedAt?: string;
  license?: PublicationLicense;
  includeSourceReferences?: boolean;
  includeRemixAttribution?: boolean;
  cover?: PublicationCoverInput;
  comments?: PublicationMetadata["comments"];
  ratings?: PublicationMetadata["ratings"];
}

export function createPublicationShareId(): string {
  return `gbk_${uuid().replace(/-/g, "").slice(0, 20)}`;
}

export function slugifyPublicationPath(value: string, fallback = "book"): string {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

  return slug || fallback;
}

export function normalizeGitHubRepoName(value: string): string {
  return slugifyPublicationPath(value, "goose-book")
    .replace(/\.git$/i, "")
    .slice(0, 96);
}

export function buildDefaultPublicationRepoName(title: string): string {
  return normalizeGitHubRepoName(`goose-book-${title}`);
}

export function buildGitHubRepoNameConflictFallback(
  repoName: string,
  shareId: string
): string {
  const suffix = shareId.replace(/[^a-z0-9]/gi, "").slice(-6).toLowerCase();
  return normalizeGitHubRepoName(`${repoName}-${suffix || "book"}`);
}

function stripMarkdown(value: string): string {
  return value
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_>~-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function estimateReadingTimeMinutes(value: string): number {
  const words = value.trim().split(/\s+/).filter(Boolean).length;
  const cjkChars = (value.match(/[\u3400-\u9fff]/g) ?? []).length;
  const units = Math.max(words, Math.ceil(cjkChars / 2));
  return Math.max(1, Math.ceil(units / 420));
}

function selectStoryLayer(story: Story) {
  return (
    story.layers.find((layer) => layer.level === story.currentLayer) ??
    story.layers[story.layers.length - 1] ??
    story.layers[0]
  );
}

function chaptersFromStory(story: Story): StoryChapter[] {
  const layer = selectStoryLayer(story);
  if (!layer) {
    return [];
  }

  return parseChaptersFromLayer(layer);
}

function chaptersFromBookProject(project: BookProject): StoryChapter[] {
  return project.chapters
    .filter((chapter) => chapter.content.trim() || chapter.summary.trim())
    .sort((left, right) => left.order - right.order)
    .map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      order: chapter.order,
      layerLevel: 2,
      anchor: slugifyPublicationPath(chapter.title, `chapter-${chapter.order}`),
      content: chapter.content || chapter.summary,
      summary: stripMarkdown(chapter.summary || chapter.content).slice(0, 180),
      estimatedReadTime: estimateReadingTimeMinutes(
        chapter.content || chapter.summary
      ),
    }));
}

function getSourceStory(input: BuildPublicationPackageInput): Story {
  if (input.source.bookProject) {
    return createStoryFromBookProject(input.source.bookProject);
  }

  if (input.source.story) {
    return input.source.story;
  }

  throw new Error("A Story or BookProject is required for publication.");
}

function getSourceChapters(
  input: BuildPublicationPackageInput,
  story: Story
): StoryChapter[] {
  if (input.source.bookProject) {
    return chaptersFromBookProject(input.source.bookProject);
  }

  return chaptersFromStory(story);
}

function buildBookMarkdown({
  chapters,
  includeSourceReferences,
  story,
}: {
  chapters: StoryChapter[];
  includeSourceReferences: boolean;
  story: Story;
}): string {
  const parts = [`# ${story.title}`];

  if (story.subtitle) {
    parts.push(story.subtitle);
  }

  for (const chapter of chapters) {
    parts.push(chapter.content?.trim() || `## ${chapter.title}`);
  }

  if (includeSourceReferences && story.sourceReferences.length > 0) {
    parts.push("## Source References");
    parts.push(story.sourceReferences.map((reference) => `- ${reference}`).join("\n"));
  }

  return `${parts.filter(Boolean).join("\n\n")}\n`;
}

function buildReadme({
  license,
  manifest,
}: {
  license: PublicationLicense;
  manifest: PublicationManifest;
}): string {
  const licenseLabel = getLicenseLabel(license);
  const subtitle = manifest.subtitle ? `\n\n${manifest.subtitle}` : "";

  return `# ${manifest.title}${subtitle}

Published with Goose Book.

## Read

- Markdown: ./book.md
- Manifest: ./goose-book.json

## License

${licenseLabel}
`;
}

function getLicenseLabel(license: PublicationLicense): string {
  switch (license) {
    case "cc-by-4.0":
      return "Creative Commons Attribution 4.0 International";
    case "cc-by-nc-4.0":
      return "Creative Commons Attribution-NonCommercial 4.0 International";
    case "cc0":
      return "CC0 1.0 Universal";
    case "mit":
      return "MIT License";
    case "all-rights-reserved":
    default:
      return "All rights reserved.";
  }
}

function buildLicenseFile(license: PublicationLicense): PublicationPackageFile | null {
  if (license === "all-rights-reserved") {
    return null;
  }

  return {
    path: "LICENSE",
    content: `${getLicenseLabel(license)}\n`,
    contentType: "text/plain;charset=utf-8",
  };
}

function buildCoverSvg(story: Story): string {
  const palette = story.cover?.palette ?? ["#FBB929", "#6BAA75"];
  const [start, end] = palette;
  const safeTitle = escapeXml(story.title);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1600" role="img" aria-label="${safeTitle}">
  <defs>
    <linearGradient id="cover" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${start}" />
      <stop offset="100%" stop-color="${end}" />
    </linearGradient>
  </defs>
  <rect width="1200" height="1600" rx="96" fill="url(#cover)" />
  <circle cx="960" cy="260" r="160" fill="rgba(255,255,255,0.24)" />
  <path d="M240 1130c190-110 350-110 540 0" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="36" stroke-linecap="round" />
  <text x="120" y="760" fill="#fff" font-family="ui-serif, serif" font-size="94" font-weight="800">${safeTitle}</text>
</svg>
`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildRawUrl(owner: string, repo: string, branch: string, path: string) {
  return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
}

function buildRepoUrl(owner: string, repo: string) {
  return `https://github.com/${owner}/${repo}`;
}

function getRemixPermission(story: Story): RemixPermission {
  return story.remixPermission ?? "no-remix";
}

function buildChapterFiles(chapters: StoryChapter[]): PublicationPackageFile[] {
  return chapters.map((chapter, index) => ({
    path: `chapters/${String(index + 1).padStart(3, "0")}-${slugifyPublicationPath(
      chapter.title,
      `chapter-${index + 1}`
    )}.md`,
    content: `${chapter.content?.trim() || `## ${chapter.title}`}\n`,
    contentType: "text/markdown;charset=utf-8",
  }));
}

function normalizeCoverInput(
  cover: PublicationCoverInput | undefined,
  now: string
) {
  if (!cover || cover.mode === "procedural") {
    return {
      assetPath: "cover.svg",
      manifestCover: {
        path: "cover.svg",
        algorithm: "procedural-v1" as const,
        mode: "procedural" as const,
        width: 1200,
        height: 1600,
      },
      metadataCover: undefined,
      uploadedFile: undefined,
    };
  }

  const assetPath = cover.assetPath ?? "cover-custom.webp";
  const width = cover.width ?? 800;
  const height = cover.height ?? 1200;
  const rawContent = cover.content ?? "";
  const base64Content = rawContent.includes(",")
    ? rawContent.split(",").pop() ?? ""
    : rawContent;

  return {
    assetPath,
    manifestCover: {
      path: assetPath,
      algorithm: "procedural-v1" as const,
      mode: "uploaded" as const,
      fallbackPath: "cover.svg",
      width,
      height,
    },
    metadataCover: {
      mode: "uploaded" as const,
      originalAssetPath: cover.originalAssetPath,
      width,
      height,
      aspectRatio: "2:3" as const,
      updatedAt: now,
    },
    uploadedFile: rawContent
      ? {
          path: assetPath,
          content: base64Content,
          contentType: cover.contentType ?? "image/webp",
          encoding: "base64" as const,
        }
      : undefined,
  };
}

export function buildPublicationPackage(
  input: BuildPublicationPackageInput
): PublicationPackage {
  const story = getSourceStory(input);
  const chapters = getSourceChapters(input, story);
  const branch = input.branch ?? DEFAULT_BRANCH;
  const now = input.publishedAt ?? new Date().toISOString();
  const license = input.license ?? "all-rights-reserved";
  const repoUrl = buildRepoUrl(input.repoOwner, input.repoName);
  const rawManifestUrl = buildRawUrl(
    input.repoOwner,
    input.repoName,
    branch,
    "goose-book.json"
  );
  const shareId = createPublicationShareId();
  const bookMarkdown = buildBookMarkdown({
    chapters,
    includeSourceReferences: input.includeSourceReferences ?? false,
    story,
  });
  const description =
    story.subtitle?.trim() ||
    story.layers[0]?.keyTakeaway?.trim() ||
    stripMarkdown(bookMarkdown).slice(0, 220);
  const readingTime = estimateReadingTimeMinutes(bookMarkdown);
  const genre =
    input.source.bookProject?.genre ?? "knowledge-story";
  const coverOutput = normalizeCoverInput(input.cover, now);
  const manifest: PublicationManifest = {
    schemaVersion: "goose-book-publication-v1",
    shareId,
    title: story.title,
    subtitle: story.subtitle,
    summary: description,
    language: story.language,
    genre,
    visibility: input.visibility,
    readingTime,
    publishedAt: now,
    updatedAt: now,
    source: {
      type: "goose-book",
      appVersion: input.appVersion ?? APP_VERSION,
    },
    author: {
      displayName: input.author.displayName,
      githubLogin: input.author.githubLogin,
      githubUrl: input.author.githubUrl,
    },
    cover: coverOutput.manifestCover,
    files: {
      markdown: "book.md",
      chaptersDir: chapters.length > 0 ? "chapters" : undefined,
    },
    remix: {
      permission: getRemixPermission(story),
      attribution:
        input.includeRemixAttribution === false
          ? null
          : story.remixAttribution ?? null,
    },
    license,
  };
  const metadata: PublicationMetadata = {
    shareId,
    title: story.title,
    description,
    tags: story.tags,
    genres: [genre],
    language: story.language,
    readingTime,
    coverUrl: buildRawUrl(input.repoOwner, input.repoName, branch, coverOutput.assetPath),
    cover: coverOutput.metadataCover
      ? {
          ...coverOutput.metadataCover,
          coverUrl: buildRawUrl(
            input.repoOwner,
            input.repoName,
            branch,
            coverOutput.assetPath
          ),
        }
      : {
          mode: "procedural",
          coverUrl: buildRawUrl(input.repoOwner, input.repoName, branch, "cover.svg"),
          width: 1200,
          height: 1600,
          aspectRatio: "2:3",
          updatedAt: now,
        },
    comments: input.comments,
    ratings: input.ratings,
    bundleUrl: repoUrl,
    rawManifestUrl,
    publishedAt: now,
    updatedAt: now,
  };
  const files: PublicationPackageFile[] = [
    {
      path: "README.md",
      content: buildReadme({ license, manifest }),
      contentType: "text/markdown;charset=utf-8",
    },
    {
      path: "goose-book.json",
      content: `${JSON.stringify(manifest, null, 2)}\n`,
      contentType: "application/json;charset=utf-8",
    },
    {
      path: "metadata.json",
      content: `${JSON.stringify(metadata, null, 2)}\n`,
      contentType: "application/json;charset=utf-8",
    },
    {
      path: "book.md",
      content: bookMarkdown,
      contentType: "text/markdown;charset=utf-8",
    },
    {
      path: "cover.svg",
      content: buildCoverSvg(story),
      contentType: "image/svg+xml;charset=utf-8",
    },
    ...(coverOutput.uploadedFile ? [coverOutput.uploadedFile] : []),
    ...buildChapterFiles(chapters),
  ];
  const licenseFile = buildLicenseFile(license);
  if (licenseFile) {
    files.push(licenseFile);
  }

  return {
    shareId,
    repoName: input.repoName,
    branch,
    manifest,
    metadata,
    files,
    warnings: validatePublicationSafety({
      content: files.map((file) => file.content).join("\n\n"),
      license,
      title: story.title,
      visibility: input.visibility,
    }),
  };
}

function dateToDosTime(date: Date) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime =
    (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const dosDate =
    ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { dosDate, dosTime };
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint16(target: number[], value: number) {
  target.push(value & 0xff, (value >>> 8) & 0xff);
}

function writeUint32(target: number[], value: number) {
  target.push(
    value & 0xff,
    (value >>> 8) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 24) & 0xff
  );
}

function appendBytes(target: number[], bytes: Uint8Array) {
  for (const byte of bytes) {
    target.push(byte);
  }
}

export function createPublicationZipBlob(pkg: PublicationPackage): Blob {
  const encoder = new TextEncoder();
  const output: number[] = [];
  const centralDirectory: number[] = [];
  const now = new Date();
  const { dosDate, dosTime } = dateToDosTime(now);

  for (const file of pkg.files) {
    const pathBytes = encoder.encode(file.path);
    const contentBytes = encoder.encode(file.content);
    const checksum = crc32(contentBytes);
    const localHeaderOffset = output.length;

    writeUint32(output, 0x04034b50);
    writeUint16(output, 20);
    writeUint16(output, 0);
    writeUint16(output, 0);
    writeUint16(output, dosTime);
    writeUint16(output, dosDate);
    writeUint32(output, checksum);
    writeUint32(output, contentBytes.length);
    writeUint32(output, contentBytes.length);
    writeUint16(output, pathBytes.length);
    writeUint16(output, 0);
    appendBytes(output, pathBytes);
    appendBytes(output, contentBytes);

    writeUint32(centralDirectory, 0x02014b50);
    writeUint16(centralDirectory, 20);
    writeUint16(centralDirectory, 20);
    writeUint16(centralDirectory, 0);
    writeUint16(centralDirectory, 0);
    writeUint16(centralDirectory, dosTime);
    writeUint16(centralDirectory, dosDate);
    writeUint32(centralDirectory, checksum);
    writeUint32(centralDirectory, contentBytes.length);
    writeUint32(centralDirectory, contentBytes.length);
    writeUint16(centralDirectory, pathBytes.length);
    writeUint16(centralDirectory, 0);
    writeUint16(centralDirectory, 0);
    writeUint16(centralDirectory, 0);
    writeUint16(centralDirectory, 0);
    writeUint32(centralDirectory, 0);
    writeUint32(centralDirectory, localHeaderOffset);
    appendBytes(centralDirectory, pathBytes);
  }

  const centralDirectoryOffset = output.length;
  appendBytes(output, new Uint8Array(centralDirectory));
  writeUint32(output, 0x06054b50);
  writeUint16(output, 0);
  writeUint16(output, 0);
  writeUint16(output, pkg.files.length);
  writeUint16(output, pkg.files.length);
  writeUint32(output, centralDirectory.length);
  writeUint32(output, centralDirectoryOffset);
  writeUint16(output, 0);

  return new Blob([new Uint8Array(output)], { type: "application/zip" });
}

export function downloadPublicationPackage(pkg: PublicationPackage): void {
  const blob = createPublicationZipBlob(pkg);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${pkg.repoName}.zip`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
