import "server-only";

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

import { MAX_URL_LENGTH } from "@/lib/validation";

const FETCH_TIMEOUT_MS = 5_000;
const MAX_HTML_BYTES = 1_000_000;
const MAX_REDIRECTS = 3;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export async function discoverProductImage(
  productUrl: string,
): Promise<string | undefined> {
  try {
    let currentUrl = await requirePublicWebUrl(productUrl);

    for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
      const response = await fetch(currentUrl, {
        cache: "no-store",
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en;q=0.8,*;q=0.5",
          "User-Agent": "Mozilla/5.0 (compatible; WishyImagePreview/1.0)",
        },
        redirect: "manual",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });

      if (REDIRECT_STATUSES.has(response.status)) {
        const location = response.headers.get("location");
        await response.body?.cancel();
        if (!location || redirectCount === MAX_REDIRECTS) {
          return undefined;
        }
        currentUrl = await requirePublicWebUrl(
          new URL(location, currentUrl).toString(),
        );
        continue;
      }

      if (!response.ok || !isHtmlResponse(response)) {
        await response.body?.cancel();
        return undefined;
      }

      const declaredLength = Number(response.headers.get("content-length"));
      if (Number.isFinite(declaredLength) && declaredLength > MAX_HTML_BYTES) {
        await response.body?.cancel();
        return undefined;
      }

      const html = await readLimitedText(response);
      if (html === undefined) {
        return undefined;
      }

      for (const candidate of extractImageCandidates(html)) {
        try {
          const imageUrl = await requirePublicWebUrl(
            new URL(decodeHtmlEntities(candidate), currentUrl).toString(),
          );
          if (imageUrl.href.length <= MAX_URL_LENGTH) {
            return imageUrl.href;
          }
        } catch {
          // Try the next metadata candidate.
        }
      }

      return undefined;
    }
  } catch {
    // Image discovery must never prevent an admin from saving a gift.
  }

  return undefined;
}

async function requirePublicWebUrl(value: string): Promise<URL> {
  const url = new URL(value);
  if (
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    url.username ||
    url.password ||
    !url.hostname
  ) {
    throw new Error("Only public HTTP URLs are supported.");
  }

  if (
    url.port &&
    !(
      (url.protocol === "http:" && url.port === "80") ||
      (url.protocol === "https:" && url.port === "443")
    )
  ) {
    throw new Error("Non-standard ports are not supported.");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (isLocalHostname(hostname)) {
    throw new Error("Local hosts are not supported.");
  }

  const addressType = isIP(hostname);
  if (addressType > 0) {
    if (!isPublicIpAddress(hostname, addressType)) {
      throw new Error("Private addresses are not supported.");
    }
    return url;
  }

  const addresses = await lookup(hostname, { all: true, verbatim: true });
  if (
    addresses.length === 0 ||
    addresses.some(({ address, family }) =>
      !isPublicIpAddress(address, family),
    )
  ) {
    throw new Error("The host did not resolve to a public address.");
  }

  return url;
}

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    !hostname.includes(".") ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".lan")
  );
}

function isPublicIpAddress(address: string, family: number | string): boolean {
  if (family === 4 || family === "IPv4") {
    return isPublicIpv4(address);
  }
  if (family === 6 || family === "IPv6") {
    return isPublicIpv6(address);
  }
  return false;
}

function isPublicIpv4(address: string): boolean {
  const octets = address.split(".").map(Number);
  if (
    octets.length !== 4 ||
    octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  ) {
    return false;
  }

  const [a, b] = octets;
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51) ||
    (a === 203 && b === 0) ||
    a >= 224
  );
}

function isPublicIpv6(address: string): boolean {
  const bytes = ipv6ToBytes(address);
  if (!bytes) {
    return false;
  }

  const isIpv4Mapped =
    bytes.slice(0, 10).every((byte) => byte === 0) &&
    bytes[10] === 0xff &&
    bytes[11] === 0xff;
  if (isIpv4Mapped) {
    return isPublicIpv4(bytes.slice(12).join("."));
  }

  const isGlobalUnicast = (bytes[0] & 0xe0) === 0x20;
  const isDocumentation =
    bytes[0] === 0x20 &&
    bytes[1] === 0x01 &&
    bytes[2] === 0x0d &&
    bytes[3] === 0xb8;
  const isTeredo =
    bytes[0] === 0x20 &&
    bytes[1] === 0x01 &&
    bytes[2] === 0 &&
    bytes[3] === 0;
  const isSixToFour = bytes[0] === 0x20 && bytes[1] === 0x02;

  return isGlobalUnicast && !isDocumentation && !isTeredo && !isSixToFour;
}

function ipv6ToBytes(address: string): number[] | undefined {
  let value = address.toLowerCase().split("%", 1)[0];
  if (value.includes(".")) {
    const lastColon = value.lastIndexOf(":");
    const ipv4 = value.slice(lastColon + 1);
    const octets = ipv4.split(".").map(Number);
    if (
      octets.length !== 4 ||
      octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
    ) {
      return undefined;
    }
    value = `${value.slice(0, lastColon)}:${(
      (octets[0] << 8) |
      octets[1]
    ).toString(16)}:${((octets[2] << 8) | octets[3]).toString(16)}`;
  }

  const halves = value.split("::");
  if (halves.length > 2) {
    return undefined;
  }

  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || missing < 0) {
    return undefined;
  }

  const parts = [
    ...left,
    ...Array.from({ length: missing }, () => "0"),
    ...right,
  ];
  if (parts.length !== 8 || parts.some((part) => !/^[\da-f]{1,4}$/.test(part))) {
    return undefined;
  }

  return parts.flatMap((part) => {
    const value = Number.parseInt(part, 16);
    return [value >> 8, value & 0xff];
  });
}

function isHtmlResponse(response: Response): boolean {
  const contentType = response.headers.get("content-type")?.toLowerCase();
  return Boolean(
    contentType?.includes("text/html") ||
      contentType?.includes("application/xhtml+xml"),
  );
}

async function readLimitedText(response: Response): Promise<string | undefined> {
  if (!response.body) {
    return "";
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let byteCount = 0;
  let text = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      return text + decoder.decode();
    }

    byteCount += value.byteLength;
    if (byteCount > MAX_HTML_BYTES) {
      await reader.cancel();
      return undefined;
    }
    text += decoder.decode(value, { stream: true });
  }
}

function extractImageCandidates(html: string): string[] {
  const values = new Map<string, string[]>();

  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attributes = parseTagAttributes(tag);
    const key = (
      attributes.get("property") ??
      attributes.get("name") ??
      attributes.get("itemprop")
    )?.toLowerCase();
    const content = attributes.get("content");
    if (key && content) {
      values.set(key, [...(values.get(key) ?? []), content]);
    }
  }

  const candidates = [
    ...(values.get("og:image:secure_url") ?? []),
    ...(values.get("og:image") ?? []),
    ...(values.get("twitter:image") ?? []),
    ...(values.get("twitter:image:src") ?? []),
    ...(values.get("image") ?? []),
  ];

  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const attributes = parseTagAttributes(tag);
    const rel = attributes.get("rel")?.toLowerCase().split(/\s+/) ?? [];
    const href = attributes.get("href");
    if (rel.includes("image_src") && href) {
      candidates.push(href);
    }
  }

  candidates.push(...extractJsonLdImages(html));
  return candidates;
}

function parseTagAttributes(tag: string): Map<string, string> {
  const attributes = new Map<string, string>();
  const contents = tag.replace(/^<\/?[\w:-]+/, "").replace(/\/?\s*>$/, "");
  const pattern =
    /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

  for (const match of contents.matchAll(pattern)) {
    attributes.set(
      match[1].toLowerCase(),
      decodeHtmlEntities(match[2] ?? match[3] ?? match[4] ?? ""),
    );
  }
  return attributes;
}

function extractJsonLdImages(html: string): string[] {
  const images: string[] = [];
  const scripts = html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi);

  for (const match of scripts) {
    const attributes = parseTagAttributes(`<script ${match[1]}>`);
    if (attributes.get("type")?.toLowerCase() !== "application/ld+json") {
      continue;
    }

    try {
      collectProductImages(JSON.parse(match[2].trim()), images);
    } catch {
      // Ignore malformed structured data and continue with other scripts.
    }
  }

  return images;
}

function collectProductImages(value: unknown, images: string[]): void {
  if (Array.isArray(value)) {
    value.forEach((entry) => collectProductImages(entry, images));
    return;
  }
  if (!value || typeof value !== "object") {
    return;
  }

  const record = value as Record<string, unknown>;
  const types = Array.isArray(record["@type"])
    ? record["@type"]
    : [record["@type"]];
  if (types.some((type) => type === "Product")) {
    collectImageValues(record.image, images);
  }

  Object.values(record).forEach((entry) => collectProductImages(entry, images));
}

function collectImageValues(value: unknown, images: string[]): void {
  if (typeof value === "string") {
    images.push(value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((entry) => collectImageValues(entry, images));
    return;
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    collectImageValues(record.url ?? record.contentUrl, images);
  }
}

function decodeHtmlEntities(value: string): string {
  return value.replace(
    /&(?:amp|quot|apos|lt|gt|#\d+|#x[\da-f]+);/gi,
    (entity) => {
      const normalized = entity.toLowerCase();
      if (normalized === "&amp;") return "&";
      if (normalized === "&quot;") return '"';
      if (normalized === "&apos;") return "'";
      if (normalized === "&lt;") return "<";
      if (normalized === "&gt;") return ">";
      const isHex = normalized.startsWith("&#x");
      const codePoint = Number.parseInt(
        normalized.slice(isHex ? 3 : 2, -1),
        isHex ? 16 : 10,
      );
      return Number.isSafeInteger(codePoint)
        ? String.fromCodePoint(codePoint)
        : entity;
    },
  );
}
