import net from "node:net";

const PRIVATE_IPV4_RANGES = [
  /^0\./,
  /^10\./,
  /^127\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^192\.0\.0\./,
  /^192\.168\./,
  /^198\.(1[8-9])\./,
  /^169\.254\./,
  /^22[4-9]\./,
  /^23\d\./,
  /^24\d\./,
  /^25[0-5]\./,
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

    const hostname = normalizeHostname(url.hostname);
    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal") ||
      hostname === "metadata.google.internal"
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
      if (isPrivateIpv6(hostname)) {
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

function normalizeHostname(hostname: string): string {
  return hostname.toLowerCase().replace(/^\[/, "").replace(/\]$/, "");
}

function isPrivateIpv4(hostname: string): boolean {
  return PRIVATE_IPV4_RANGES.some((pattern) => pattern.test(hostname));
}

function isPrivateIpv6(hostname: string): boolean {
  return (
    hostname === "::" ||
    hostname === "::1" ||
    hostname.startsWith("fc") ||
    hostname.startsWith("fd") ||
    hostname.startsWith("fe80:") ||
    hostname.startsWith("ff")
  );
}

function isPrivateIp(address: string): boolean {
  const normalized = normalizeHostname(address);
  const ipVersion = net.isIP(normalized);
  if (ipVersion === 4) {
    return isPrivateIpv4(normalized);
  }
  if (ipVersion === 6) {
    return isPrivateIpv6(normalized);
  }
  return false;
}

export async function assertPublicHostname(
  normalizedUrl: string
): Promise<void> {
  const hostname = normalizeHostname(new URL(normalizedUrl).hostname);
  const ipVersion = net.isIP(hostname);

  if (ipVersion !== 0) {
    if (isPrivateIp(hostname)) {
      throw new Error("Private network URLs are not allowed.");
    }
    return;
  }

  try {
    const dns = await import("node:dns/promises");
    const addresses = await dns.lookup(hostname, { all: true, verbatim: true });
    if (addresses.some((address) => isPrivateIp(address.address))) {
      throw new Error("Private network URLs are not allowed.");
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Private network URLs are not allowed."
    ) {
      throw error;
    }
  }
}
