const ALLOWED_PROTOCOLS = new Set(["https:", "mailto:"]);

// Control characters (tab, newline, NUL...) can hide a scheme from naive checks
// (for example "java\tscript:alert(1)"), so they are rejected anywhere. Plain
// spaces are fine inside a URL ("?subject=Pricing question") but not around it.
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;

/** Protocol of an absolute URL, lowercased ("https:"), or null for relative/invalid values. */
function protocolOf(value: string): string | null {
  try {
    return new URL(value).protocol;
  } catch {
    return null;
  }
}

/**
 * Returns true when a CMS-provided href is safe to put in a link:
 * - same-site paths ("/pricing") and in-page anchors ("#plans")
 * - absolute https: and mailto: URLs (any letter case)
 * Everything else is rejected: javascript:, data:, vbscript:, plain http:,
 * protocol-relative "//evil.example" and backslash tricks like "/\evil.example".
 */
export function isSafeHref(value: string): boolean {
  if (value.length === 0 || value.length > 2048) return false;
  if (CONTROL_CHARS.test(value)) return false;
  if (value !== value.trim()) return false;
  if (value.startsWith("#")) return true;
  if (value.startsWith("/")) return !value.startsWith("//") && !value.startsWith("/\\");

  const protocol = protocolOf(value);
  return protocol !== null && ALLOWED_PROTOCOLS.has(protocol);
}

export type HrefKind = "internal" | "external" | "mailto";

/**
 * How a (safe) href should be rendered: internal links use the Next.js router,
 * external https links open in a new tab, mailto links hand off to the mail app.
 * Uses the parsed protocol, so "HTTPS://…" and "MAILTO:…" are classified correctly.
 */
export function hrefKind(value: string): HrefKind {
  const protocol = protocolOf(value);
  if (protocol === "https:") return "external";
  if (protocol === "mailto:") return "mailto";
  return "internal";
}
