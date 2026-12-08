import { afterEach, describe, expect, it, vi } from "vitest";
import { sanitizeForLog, warn } from "./log";

afterEach(() => vi.restoreAllMocks());

describe("sanitizeForLog", () => {
  it("replaces control characters", () => {
    expect(sanitizeForLog("a\nb\rc\u0000d")).toBe("a?b?c?d");
  });

  it("truncates long values", () => {
    expect(sanitizeForLog("x".repeat(100), 10)).toBe(`${"x".repeat(10)}…`);
  });

  it("stringifies non-string values", () => {
    expect(sanitizeForLog(3)).toBe("3");
    expect(sanitizeForLog({ a: 1 })).toBe('{"a":1}');
    expect(sanitizeForLog(undefined)).toBe("undefined");
  });
});

describe("warn", () => {
  it("prefixes the message and sanitizes every detail", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    warn("Something", { type: "evil\nline" });
    expect(spy).toHaveBeenCalledWith("[page-builder] Something", { type: "evil?line" });
  });
});
