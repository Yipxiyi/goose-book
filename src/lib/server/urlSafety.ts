import net from "node:net";

const PRIVATE_IPV4_RANGES = [
  /^10\./,
  /^127\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\./,
];

export function validatePublicUrl(value: string): {
  ok: boolean;
  error?: string;
  normalizedUrl?: string;
} {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) {
      return {
        ok: false,
        error: "Only http and https URLs are supported.",
      };
    }

    const hostname = url.hostname.toLowerCase();
    if (
      hostname === "localhost" ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal")
    ) {
      return {
        ok: false,
        error: "Private or local URLs are not allowed.",
      };
    }

    if (net.isIP(hostname) === 4) {
      if (PRIVATE_IPV4_RANGES.some((pattern) => pattern.test(hostname))) {
        return {
          ok: false,
          error: "Private network URLs are not allowed.",
        };
      }
    }

    if (net.isIP(hostname) === 6) {
      if (hostname === "::1" || hostname.startsWith("fe80:")) {
        return {
          ok: false,
          error: "Private network URLs are not allowed.",
        };
      }
    }

    return {
      ok: true,
      normalizedUrl: url.toString(),
    };
  } catch {
    return {
      ok: false,
      error: "Invalid URL.",
    };
  }
}
