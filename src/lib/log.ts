// C0 controls, DEL, C1 controls (incl. NEL U+0085 and CSI U+009B) and the
// Unicode line/paragraph separators: anything a log viewer or terminal may
// treat as a line break or an escape sequence.
const LOG_UNSAFE_CHARS = /[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g;

export const DEFAULT_LOG_LENGTH = 80;

/** JSON when possible; never throws (circular objects, BigInt, null-prototype objects). */
function stringify(value: unknown): string {
  try {
    const json = JSON.stringify(value);
    if (json !== undefined) return json;
  } catch {
    // fall through
  }
  try {
    return String(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
}

/**
 * Values that come from the CMS end up in server logs. Strip control characters
 * (so a crafted "type" cannot forge extra log lines) and cap the length.
 * Truncation counts code points, so an emoji is never split in half.
 */
export function sanitizeForLog(value: unknown, maxLength = DEFAULT_LOG_LENGTH): string {
  const text = typeof value === "string" ? value : stringify(value);
  const chars = Array.from(text.replace(LOG_UNSAFE_CHARS, "?"));
  return chars.length > maxLength ? `${chars.slice(0, maxLength).join("")}…` : chars.join("");
}

export function warn(message: string, details: Record<string, unknown> = {}, maxLength = DEFAULT_LOG_LENGTH): void {
  const safe = Object.fromEntries(Object.entries(details).map(([k, v]) => [k, sanitizeForLog(v, maxLength)]));
  console.warn(`[page-builder] ${message}`, safe);
}
