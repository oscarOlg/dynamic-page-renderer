const ALLOWED_PROTOCOLS = new Set(["https:", "mailto:"]);

// Whitespace and control characters can hide a scheme from naive checks
// (for example "java\tscript:alert(1)"), so they are rejected outright.
const UNSAFE_CHARS = /[\u0000- \u007F]/;

/**
 * Returns true when a CMS-provided href is safe to put in a link:
 * - same-site paths ("/pricing") and in-page anchors ("#plans")
 * - absolute https: and mailto: URLs
 * Everything else is rejected: javascript:, data:, vbscript:, plain http:,
 * protocol-relative "//evil.example" and backslash tricks like "/\evil.example".
 */
export function isSafeHref(value: string): boolean {
  if (value.length === 0 || value.length > 2048) return false;
  if (UNSAFE_CHARS.test(value)) return false;
  if (value.startsWith("#")) return true;
  if (value.startsWith("/")) return !value.startsWith("//") && !value.startsWith("/\\");

  try {
    return ALLOWED_PROTOCOLS.has(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function isExternalHref(value: string): boolean {
  return value.startsWith("https:") || value.startsWith("mailto:");
}
