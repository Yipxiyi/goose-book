import DOMPurify from "dompurify";
import { marked } from "marked";
import { APP_VERSION } from "@/constants";
import type { ExportConfig, LearningPath, Story, StoryLayer } from "@/types";

const EXPORT_FONT_STACK =
  '"Noto Serif CJK SC", "Noto Serif CJK TC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Georgia, serif';
const EXPORT_UI_FONT_STACK =
  '"Noto Sans CJK SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Arial, sans-serif';

interface Html2PdfWorker {
  from(src: HTMLElement | string | HTMLCanvasElement | HTMLImageElement): this;
  toPdf(): this;
  outputPdf(type?: string, options?: unknown): Promise<unknown>;
  get(key: string, cbk?: (value: unknown) => void): Promise<unknown>;
  set(options: Record<string, unknown>): this;
}

interface Html2PdfModule {
  default: {
    (): Html2PdfWorker;
  };
}

interface JsPdfLike {
  internal: {
    getNumberOfPages(): number;
    pageSize: {
      getWidth(): number;
      getHeight(): number;
    };
  };
  setPage(page: number): void;
  setFontSize(size: number): void;
  setTextColor(red: number, green: number, blue: number): void;
  text(
    text: string,
    x: number,
    y: number,
    options?: { align?: "left" | "center" | "right" }
  ): void;
}

interface EpubModule {
  default: (
    options: {
      title: string;
      author: string | string[];
      publisher: string;
      description?: string;
      cover?: string;
      tocTitle?: string;
      numberChaptersInTOC?: boolean;
      prependChapterTitles?: boolean;
      date?: string;
      lang?: string;
      css?: string;
      version?: number;
      ignoreFailedDownloads?: boolean;
    },
    content: Array<{
      title: string;
      content: string;
      excludeFromToc?: boolean;
      beforeToc?: boolean;
      filename?: string;
    }>,
    ...args: Array<boolean | number>
  ) => Promise<Blob>;
}

export interface ExportCollection {
  slug: string;
  title: string;
  description?: string;
  stories: Story[];
  prefaceMarkdown?: string;
  learningPath?: LearningPath;
}

export interface ExportPreview {
  storyCount: number;
  estimatedBytes: number;
  estimatedLabel: string;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
  exportedCount: number;
  skippedStories: string[];
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function sanitizeFilename(value: string): string {
  const safe = value
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return safe || "goose-book-export";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeMarkdown(markdown: string): string {
  return markdown.replace(/\n{3,}/g, "\n\n").trim();
}

function getOrderedLayers(story: Story, config: ExportConfig): StoryLayer[] {
  const ordered = [...story.layers].sort((left, right) => left.level - right.level);
  if (config.currentLayerOnly) {
    return [
      ordered.find((layer) => layer.level === story.currentLayer) ?? ordered[0],
    ].filter(Boolean) as StoryLayer[];
  }

  return ordered;
}

function buildStoryMetadata(story: Story): string[] {
  return [
    `Title: ${story.title}`,
    `Topic: ${story.topic}`,
    `Language: ${story.language}`,
    `Narrative Style: ${story.narrativeStyleName ?? story.narrativeStyle}`,
    `Created At: ${story.createdAt}`,
    `Read Time: ${Math.max(story.estimatedReadTime, 0)} seconds`,
  ];
}

export class ExportService {
  estimateCollection(collection: ExportCollection, format: ExportConfig["format"]): ExportPreview {
    const markdown = this.buildCollectionMarkdown(collection, {
      format,
      includeCuriosityLinks: true,
      includeMetadata: true,
    });
    const bytes = new TextEncoder().encode(markdown).length;
    const multiplier =
      format === "pdf" ? 2.4 : format === "markdown" ? 1 : format === "kindle-epub" ? 1.35 : 1.5;
    const estimatedBytes = Math.ceil(bytes * multiplier);
    return {
      storyCount: collection.stories.length,
      estimatedBytes,
      estimatedLabel: formatFileSize(estimatedBytes),
    };
  }

  async exportCollection(
    collection: ExportCollection,
    config: ExportConfig
  ): Promise<ExportResult> {
    const activeStories = collection.stories.filter((story) => story.layers.length > 0);
    const skippedStories = collection.stories
      .filter((story) => story.layers.length === 0)
      .map((story) => story.title);
    const normalized: ExportCollection = {
      ...collection,
      stories: activeStories,
    };

    const extension =
      config.format === "markdown"
        ? "md"
        : config.format === "pdf"
        ? "pdf"
        : "epub";
    const filename = `${sanitizeFilename(collection.title)}${
      config.format === "kindle-epub" ? "-kindle" : ""
    }.${extension}`;

    if (config.format === "markdown") {
      const markdown = this.buildCollectionMarkdown(normalized, config);
      return {
        blob: new Blob([markdown], { type: "text/markdown;charset=utf-8" }),
        filename,
        exportedCount: activeStories.length,
        skippedStories,
      };
    }

    if (config.format === "pdf") {
      const html = this.buildCollectionHtml(normalized, config);
      const blob = await this.renderPdfBlob(html, filename, collection.title);
      return {
        blob,
        filename,
        exportedCount: activeStories.length,
        skippedStories,
      };
    }

    const blob = await this.renderCollectionEpub(normalized, config);
    return {
      blob,
      filename,
      exportedCount: activeStories.length,
      skippedStories,
    };
  }

  async exportToMarkdown(story: Story, config: ExportConfig): Promise<string> {
    return this.buildStoryMarkdown(story, config);
  }

  async exportToEpub(story: Story, config: ExportConfig): Promise<Blob> {
    const collection: ExportCollection = {
      slug: slugify(story.title),
      title: story.title,
      description: story.subtitle ?? story.topic,
      stories: [story],
    };

    return this.renderCollectionEpub(collection, config);
  }

  async exportToPdf(story: Story, config: ExportConfig): Promise<Blob> {
    const html = this.buildStoryHtml(story, config);
    return this.renderPdfBlob(
      html,
      `${sanitizeFilename(story.title)}.pdf`,
      story.title
    );
  }

  downloadFile(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  private buildCollectionMarkdown(
    collection: ExportCollection,
    config: ExportConfig
  ): string {
    const sections: string[] = [`# ${collection.title}`];

    if (collection.description) {
      sections.push(collection.description);
    }

    if (collection.learningPath) {
      sections.push("## Learning Path");
      sections.push(
        collection.learningPath.steps
          .map((step, index) => `${index + 1}. ${step.topic} — ${step.note}`)
          .join("\n")
      );
    }

    if (collection.prefaceMarkdown) {
      sections.push(collection.prefaceMarkdown);
    }

    for (const story of collection.stories) {
      sections.push(this.buildStoryMarkdown(story, config));
    }

    return normalizeMarkdown(sections.join("\n\n---\n\n"));
  }

  private buildStoryMarkdown(story: Story, config: ExportConfig): string {
    const sections: string[] = [];

    if (config.includeMetadata) {
      sections.push("---");
      sections.push(...buildStoryMetadata(story));
      sections.push("---");
    }

    sections.push(`# ${story.title}`);

    if (story.subtitle) {
      sections.push(`> ${story.subtitle}`);
    }

    const layers = getOrderedLayers(story, config);
    for (const layer of layers) {
      sections.push(`## ${layer.title}`);
      if (layer.keyTakeaway) {
        sections.push(`> ${layer.keyTakeaway}`);
      }
      sections.push(layer.content.trim());
    }

    if (config.includeCuriosityLinks && story.curiosityLinks.length > 0) {
      sections.push("## Curiosity Links");
      sections.push(
        story.curiosityLinks
          .map((link) => `- **${link.toTopic}**: ${link.linkText}`)
          .join("\n")
      );
    }

    if (config.includeMetadata) {
      sections.push(`_Generated by Goose Book v${APP_VERSION}_`);
    }

    return normalizeMarkdown(sections.join("\n\n"));
  }

  private buildStoryHtml(story: Story, config: ExportConfig): string {
    return this.buildCollectionHtml(
      {
        slug: slugify(story.title),
        title: story.title,
        description: story.subtitle ?? story.topic,
        stories: [story],
      },
      config
    );
  }

  private buildCollectionHtml(
    collection: ExportCollection,
    config: ExportConfig
  ): string {
    const header = `
      <header class="export-cover">
        <div class="export-kicker">Goose Book Collection</div>
        <h1>${escapeHtml(collection.title)}</h1>
        ${
          collection.description
            ? `<p class="export-description">${escapeHtml(collection.description)}</p>`
            : ""
        }
        <p class="export-meta">${collection.stories.length} stories · Generated with Goose Book v${escapeHtml(
          APP_VERSION
        )}</p>
      </header>
    `;

    const preface =
      collection.learningPath || collection.prefaceMarkdown
        ? `
      <section class="export-section export-page-break">
        ${
          collection.learningPath
            ? `
          <h2>Learning Path</h2>
          <ol class="export-path">
            ${collection.learningPath.steps
              .map(
                (step, index) =>
                  `<li><strong>${index + 1}. ${escapeHtml(step.topic)}</strong><p>${escapeHtml(
                    step.note
                  )}</p></li>`
              )
              .join("")}
          </ol>
        `
            : ""
        }
        ${
          collection.prefaceMarkdown
            ? `<div class="export-preface">${this.markdownToHtml(
                collection.prefaceMarkdown
              )}</div>`
            : ""
        }
      </section>
    `
        : "";

    const storySections = collection.stories
      .map((story) => this.renderStoryHtmlSection(story, config))
      .join("");

    return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <title>${escapeHtml(collection.title)}</title>
    <style>${this.getExportCss(Boolean(config.printFriendly))}</style>
  </head>
  <body>
    ${header}
    ${preface}
    ${storySections}
  </body>
</html>`;
  }

  private renderStoryHtmlSection(story: Story, config: ExportConfig): string {
    const layers = getOrderedLayers(story, config);
    const metadata =
      config.includeMetadata
        ? `<ul class="export-story-meta">${buildStoryMetadata(story)
            .map((line) => {
              const [label, ...rest] = line.split(": ");
              return `<li><span>${escapeHtml(label)}</span><strong>${escapeHtml(
                rest.join(": ")
              )}</strong></li>`;
            })
            .join("")}</ul>`
        : "";

    const layerSections = layers
      .map(
        (layer) => `
          <section class="export-layer">
            <h3>${escapeHtml(layer.title)}</h3>
            ${
              layer.keyTakeaway
                ? `<blockquote>${escapeHtml(layer.keyTakeaway)}</blockquote>`
                : ""
            }
            <div class="export-rich-text">${this.markdownToHtml(layer.content)}</div>
          </section>
        `
      )
      .join("");

    const links =
      config.includeCuriosityLinks && story.curiosityLinks.length > 0
        ? `
        <section class="export-links">
          <h3>Curiosity Links</h3>
          <ul>
            ${story.curiosityLinks
              .map(
                (link) =>
                  `<li><strong>${escapeHtml(link.toTopic)}</strong> — ${escapeHtml(
                    link.linkText
                  )}</li>`
              )
              .join("")}
          </ul>
        </section>
      `
        : "";

    return `
      <article class="export-story export-page-break">
        <div class="export-story-kicker">${escapeHtml(
          story.narrativeStyleName ?? story.narrativeStyle
        )}</div>
        <h2>${escapeHtml(story.title)}</h2>
        ${
          story.subtitle
            ? `<p class="export-story-subtitle">${escapeHtml(story.subtitle)}</p>`
            : ""
        }
        ${metadata}
        ${layerSections}
        ${links}
      </article>
    `;
  }

  private markdownToHtml(markdown: string): string {
    const raw = marked.parse(markdown, { breaks: true, gfm: true });
    return DOMPurify.sanitize(typeof raw === "string" ? raw : String(raw));
  }

  private async renderCollectionEpub(
    collection: ExportCollection,
    config: ExportConfig
  ): Promise<Blob> {
    const { default: createEpub } = (await import(
      "epub-gen-memory/bundle"
    )) as EpubModule;
    const version = config.format === "kindle-epub" ? 2 : 3;
    const coverUrl = URL.createObjectURL(
      new Blob([this.buildCoverSvg(collection.title, collection.description)], {
        type: "image/svg+xml",
      })
    );

    try {
      const chapters = [
        collection.learningPath || collection.prefaceMarkdown
          ? {
              title: "Introduction",
              content: `
                ${
                  collection.description
                    ? `<p>${escapeHtml(collection.description)}</p>`
                    : ""
                }
                ${
                  collection.learningPath
                    ? `<ol>${collection.learningPath.steps
                        .map(
                          (step, index) =>
                            `<li><strong>${index + 1}. ${escapeHtml(
                              step.topic
                            )}</strong><p>${escapeHtml(step.note)}</p></li>`
                        )
                        .join("")}</ol>`
                    : ""
                }
                ${
                  collection.prefaceMarkdown
                    ? this.markdownToHtml(collection.prefaceMarkdown)
                    : ""
                }
              `,
              beforeToc: true,
            }
          : null,
        ...collection.stories.map((story) => ({
          title: story.title,
          content: this.renderStoryHtmlSection(story, {
            ...config,
            includeMetadata: config.includeMetadata,
          }),
          filename: `${slugify(story.title)}.xhtml`,
        })),
      ].filter(Boolean) as Array<{
        title: string;
        content: string;
        beforeToc?: boolean;
        filename?: string;
      }>;

      return await createEpub(
        {
          title: collection.title,
          author: "Goose Book",
          publisher: "Goose Book",
          description: collection.description,
          cover: coverUrl,
          tocTitle: "Contents",
          numberChaptersInTOC: true,
          prependChapterTitles: true,
          date: new Date().toISOString(),
          lang: collection.stories[0]?.language ?? "en",
          css: this.getEpubCss(config.format === "kindle-epub"),
          version,
          ignoreFailedDownloads: true,
        },
        chapters,
        version
      );
    } finally {
      URL.revokeObjectURL(coverUrl);
    }
  }

  private async renderPdfBlob(
    html: string,
    filename: string,
    title: string
  ): Promise<Blob> {
    const html2pdfModule = (await import("html2pdf.js")) as Html2PdfModule;
    const html2pdf = html2pdfModule.default;
    const container = document.createElement("div");
    container.innerHTML = html;
    container.style.position = "fixed";
    container.style.left = "-20000px";
    container.style.top = "0";
    container.style.width = "860px";
    container.style.zIndex = "-1";
    document.body.appendChild(container);

    try {
      const worker = html2pdf().set({
        filename,
        margin: [16, 14, 18, 14],
        enableLinks: true,
        pagebreak: {
          mode: ["css", "legacy"],
          avoid: ["blockquote", "pre", "table"],
        },
        image: {
          type: "jpeg",
          quality: 0.98,
        },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
        },
      });

      worker.from(container).toPdf();
      const pdf = (await worker.get("pdf")) as JsPdfLike;
      const pageCount = pdf.internal.getNumberOfPages();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      for (let page = 1; page <= pageCount; page += 1) {
        pdf.setPage(page);
        pdf.setFontSize(9);
        pdf.setTextColor(124, 131, 150);
        pdf.text(title, 14, 8);
        pdf.text(
          `Goose Book · ${page}/${pageCount}`,
          pageWidth / 2,
          pageHeight - 7,
          { align: "center" }
        );
      }

      const blob = await worker.outputPdf("blob");
      if (!(blob instanceof Blob)) {
        throw new Error("Failed to generate PDF blob");
      }
      return blob;
    } finally {
      document.body.removeChild(container);
    }
  }

  private buildCoverSvg(title: string, description?: string): string {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="1600" height="2560" viewBox="0 0 1600 2560">
        <defs>
          <linearGradient id="coverGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fef3c7" />
            <stop offset="50%" stop-color="#fde68a" />
            <stop offset="100%" stop-color="#fdba74" />
          </linearGradient>
        </defs>
        <rect width="1600" height="2560" fill="url(#coverGradient)" />
        <circle cx="1240" cy="320" r="220" fill="#f97316" fill-opacity="0.18" />
        <circle cx="260" cy="2140" r="280" fill="#f59e0b" fill-opacity="0.16" />
        <text x="140" y="240" fill="#9a3412" font-size="52" font-family=${JSON.stringify(
          EXPORT_UI_FONT_STACK
        )}>Goose Book</text>
        <text x="140" y="780" fill="#1f2937" font-size="122" font-weight="700" font-family=${JSON.stringify(
          EXPORT_UI_FONT_STACK
        )}>${escapeHtml(title)}</text>
        ${
          description
            ? `<text x="140" y="980" fill="#7c2d12" font-size="46" font-family=${JSON.stringify(
                EXPORT_UI_FONT_STACK
              )}>${escapeHtml(description)}</text>`
            : ""
        }
      </svg>
    `;
  }

  private getEpubCss(kindleFriendly: boolean): string {
    return `
      body {
        font-family: ${EXPORT_FONT_STACK};
        line-height: ${kindleFriendly ? "1.65" : "1.8"};
        color: #1f2937;
        margin: 0;
        padding: 0;
      }

      h1, h2, h3 {
        font-family: ${EXPORT_UI_FONT_STACK};
        color: #111827;
        line-height: 1.25;
      }

      h1 {
        font-size: 1.8rem;
        margin-bottom: 1rem;
      }

      h2 {
        font-size: 1.4rem;
        margin-top: 2rem;
      }

      h3 {
        font-size: 1.1rem;
        margin-top: 1.5rem;
      }

      p, li {
        font-size: 1rem;
      }

      blockquote {
        margin: 1rem 0;
        padding-left: 1rem;
        border-left: 4px solid #f59e0b;
        color: #4b5563;
      }

      ul, ol {
        padding-left: 1.4rem;
      }

      .export-story-meta {
        list-style: none;
        padding: 0;
      }

      .export-story-meta li {
        margin-bottom: 0.35rem;
      }
    `;
  }

  private getExportCss(printFriendly: boolean): string {
    return `
      :root {
        color-scheme: light;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        background: ${printFriendly ? "#ffffff" : "#f8fafc"};
        color: #1f2937;
        font-family: ${EXPORT_FONT_STACK};
      }

      .export-cover,
      .export-story,
      .export-section {
        background: #ffffff;
        width: 100%;
        padding: 48px 56px;
      }

      .export-cover {
        min-height: 420px;
        background: linear-gradient(135deg, #fff7ed, #fffbeb 55%, #fef3c7);
      }

      .export-kicker,
      .export-story-kicker {
        font-family: ${EXPORT_UI_FONT_STACK};
        text-transform: uppercase;
        letter-spacing: 0.18em;
        font-size: 12px;
        color: #c2410c;
        margin-bottom: 18px;
      }

      h1, h2, h3 {
        font-family: ${EXPORT_UI_FONT_STACK};
        line-height: 1.2;
        margin: 0 0 16px;
        color: #111827;
      }

      h1 {
        font-size: 44px;
      }

      h2 {
        font-size: 32px;
      }

      h3 {
        font-size: 22px;
        margin-top: 32px;
      }

      p, li {
        font-size: 16px;
        line-height: 1.78;
      }

      blockquote {
        margin: 18px 0;
        padding: 14px 18px;
        border-left: 4px solid #f59e0b;
        background: #fffbeb;
        color: #92400e;
      }

      ul, ol {
        padding-left: 20px;
      }

      .export-page-break {
        break-before: page;
      }

      .export-story-subtitle,
      .export-description,
      .export-meta {
        color: #6b7280;
        font-family: ${EXPORT_UI_FONT_STACK};
      }

      .export-story-meta {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        padding: 0;
        margin: 24px 0 32px;
        list-style: none;
      }

      .export-story-meta li {
        background: #f8fafc;
        border: 1px solid #e5e7eb;
        border-radius: 16px;
        padding: 12px 14px;
        font-family: ${EXPORT_UI_FONT_STACK};
      }

      .export-story-meta span {
        display: block;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: #9ca3af;
        margin-bottom: 4px;
      }

      .export-rich-text > *:first-child {
        margin-top: 0;
      }

      .export-rich-text pre,
      .export-rich-text code {
        font-family: "SFMono-Regular", ui-monospace, monospace;
      }

      .export-links ul,
      .export-path {
        margin: 0;
      }
    `;
  }
}
