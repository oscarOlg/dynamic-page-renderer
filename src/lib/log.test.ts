import { afterEach, describe, expect, it, vi } from "vitest";
import { sanitizeForLog, warn } from "./log";

afterEach(() => vi.restoreAllMocks());

describe("sanitizeForLog", () => {
  it("replaces control characters", () => {
    expect(sanitizeForLog("a\nb\rc\u0000d")).toBe("a?b?c?d");
  });

  it.each([
    ["NEL (U+0085)", "a\u0085b"],
    ["CSI (U+009B)", "a\u009Bb"],
    ["line separator (U+2028)", "a\u2028b"],
    ["paragraph separator (U+2029)", "a\u2029b"],
  ])("replaces %s, which can break or forge log lines", (_label, input) => {
    expect(sanitizeForLog(input)).toBe("a?b");
  });

  it("never splits an emoji when truncating", () => {
    const out = sanitizeForLog(`${"x".repeat(9)}😀😀`, 10);
    expect(out).toBe(`${"x".repeat(9)}😀…`);
    expect(out).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/); // no lone high surrogate
  });

  it("never throws on values JSON can't serialise", () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    const bare = Object.create(null) as Record<string, unknown>;
    bare.self = bare;

    expect(sanitizeForLog(circular)).toBe("[object Object]");
    expect(sanitizeForLog(10n)).toBe("10");
    expect(sanitizeForLog(bare)).toBe("[object Object]");
    expect(sanitizeForLog(Symbol("s"))).toBe("Symbol(s)");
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

describe("warn with a custom length", () => {
  it("keeps longer details when asked", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    warn("Long", { issues: "y".repeat(500) }, 1000);
    expect(spy).toHaveBeenCalledWith("[page-builder] Long", { issues: "y".repeat(500) });
  });
});
