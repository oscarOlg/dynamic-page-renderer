/**
 * Values that come from the CMS end up in server logs. Strip control characters
 * (so a crafted "type" cannot forge extra log lines) and cap the length.
 */
export function sanitizeForLog(value: unknown, maxLength = 80): string {
  const text = typeof value === "string" ? value : JSON.stringify(value) ?? String(value);
  const clean = text.replace(/[\u0000-\u001F\u007F]/g, "?");
  return clean.length > maxLength ? `${clean.slice(0, maxLength)}…` : clean;
}

export function warn(message: string, details: Record<string, unknown> = {}): void {
  const safe = Object.fromEntries(Object.entries(details).map(([k, v]) => [k, sanitizeForLog(v)]));
  console.warn(`[page-builder] ${message}`, safe);
}
