import { describe, expect, it } from "vitest";
import { isExternalHref, isSafeHref } from "./safe-url";

describe("isSafeHref", () => {
  it.each(["/", "/pricing", "/a/b?c=d#e", "#pricing", "https://example.com", "mailto:hi@example.com"])(
    "allows %s",
    (href) => expect(isSafeHref(href)).toBe(true),
  );

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    " javascript:alert(1)",
    "java\tscript:alert(1)",
    "java\nscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "http://example.com",
    "//evil.example",
    "/\\evil.example",
    "ftp://example.com",
    "pricing",
    "",
    `/${"a".repeat(2048)}`,
  ])("rejects %j", (href) => expect(isSafeHref(href)).toBe(false));
});

describe("isExternalHref", () => {
  it("flags https and mailto links as external", () => {
    expect(isExternalHref("https://example.com")).toBe(true);
    expect(isExternalHref("mailto:hi@example.com")).toBe(true);
    expect(isExternalHref("/pricing")).toBe(false);
    expect(isExternalHref("#top")).toBe(false);
  });
});
