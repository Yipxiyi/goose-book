import type {
  BookVisibility,
  PublicationLicense,
  PublicationSafetyWarning,
} from "@/types";

const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_PATTERN =
  /(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g;
const API_KEY_PATTERN =
  /\b(?:sk-[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9_]{20,}|api[_-]?key\s*[:=]\s*['"]?[A-Za-z0-9_-]{12,})\b/gi;
const PRIVATE_MARKER_PATTERN =
  /\b(?:private|draft|do not publish|don't publish|confidential|workspace memory|internal note)\b/gi;

function uniqueMatches(pattern: RegExp, value: string): string[] {
  return [...new Set(value.match(pattern) ?? [])].slice(0, 6);
}

function createWarning(
  kind: PublicationSafetyWarning["kind"],
  message: string,
  excerpt?: string
): PublicationSafetyWarning {
  return {
    kind,
    message,
    excerpt,
  };
}

export function scanPublicationSafety(value: string): PublicationSafetyWarning[] {
  const warnings: PublicationSafetyWarning[] = [];

  for (const match of uniqueMatches(API_KEY_PATTERN, value)) {
    warnings.push(
      createWarning(
        "api-key",
        "The package may contain an API key or access token.",
        match
      )
    );
  }

  for (const match of uniqueMatches(EMAIL_PATTERN, value)) {
    warnings.push(
      createWarning("email", "The package contains an email address.", match)
    );
  }

  for (const match of uniqueMatches(PHONE_PATTERN, value)) {
    warnings.push(
      createWarning("phone", "The package contains a phone number.", match)
    );
  }

  for (const match of uniqueMatches(PRIVATE_MARKER_PATTERN, value)) {
    warnings.push(
      createWarning(
        "private-marker",
        "The package contains words that often mark private or draft content.",
        match
      )
    );
  }

  return warnings;
}

export function validatePublicationSafety({
  content,
  license,
  title,
  visibility,
}: {
  content: string;
  license: PublicationLicense;
  title: string;
  visibility: BookVisibility;
}): PublicationSafetyWarning[] {
  const warnings = scanPublicationSafety(content);

  if (!title.trim()) {
    warnings.push({
      kind: "empty-field",
      field: "title",
      message: "The publication needs a title.",
    });
  }

  if (!license) {
    warnings.push({
      kind: "license",
      field: "license",
      message: "Choose a license before publishing.",
    });
  }

  if (visibility === "public" && warnings.length > 0) {
    warnings.push({
      kind: "visibility",
      field: "visibility",
      message: "Review warnings carefully before making this repository public.",
    });
  }

  return warnings;
}
