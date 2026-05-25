import type { PublicationCoverInput } from "@/types";

export const PUBLISHED_COVER_MAX_BYTES = 8 * 1024 * 1024;
const PUBLISHED_COVER_WIDTH = 800;
const PUBLISHED_COVER_HEIGHT = 1200;
const ACCEPTED_COVER_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function buildUploadedPublicationCover(
  file: File
): Promise<PublicationCoverInput> {
  if (!ACCEPTED_COVER_TYPES.has(file.type)) {
    throw new Error("Cover must be a PNG, JPG, or WebP image.");
  }
  if (file.size > PUBLISHED_COVER_MAX_BYTES) {
    throw new Error("Cover image must be 8MB or smaller.");
  }

  const dataUrl = await readFileAsDataUrl(file);
  const converted = await convertCoverDataUrl(dataUrl);

  return {
    mode: "uploaded",
    assetPath: "cover-custom.webp",
    originalAssetPath: `assets/cover-original.${extensionFromType(file.type)}`,
    content: converted,
    width: PUBLISHED_COVER_WIDTH,
    height: PUBLISHED_COVER_HEIGHT,
    contentType: "image/webp",
  };
}

function extensionFromType(type: string): string {
  switch (type) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
    default:
      return "webp";
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Unable to read cover image."));
      }
    });
    reader.addEventListener("error", () => {
      reject(new Error("Unable to read cover image."));
    });
    reader.readAsDataURL(file);
  });
}

async function convertCoverDataUrl(dataUrl: string): Promise<string> {
  if (typeof document === "undefined") {
    return dataUrl;
  }

  const image = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = PUBLISHED_COVER_WIDTH;
  canvas.height = PUBLISHED_COVER_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) {
    return dataUrl;
  }

  const sourceRatio = image.width / image.height;
  const targetRatio = PUBLISHED_COVER_WIDTH / PUBLISHED_COVER_HEIGHT;
  const sourceWidth =
    sourceRatio > targetRatio ? image.height * targetRatio : image.width;
  const sourceHeight =
    sourceRatio > targetRatio ? image.height : image.width / targetRatio;
  const sourceX = (image.width - sourceWidth) / 2;
  const sourceY = (image.height - sourceHeight) / 2;

  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    PUBLISHED_COVER_WIDTH,
    PUBLISHED_COVER_HEIGHT
  );

  return canvas.toDataURL("image/webp", 0.9);
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", () => reject(new Error("Unable to load cover image.")));
    image.src = dataUrl;
  });
}
