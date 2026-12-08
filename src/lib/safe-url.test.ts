import { describe, expect, it } from "vitest";
import { hrefKind, isSafeHref } from "./safe-url";

describe("isSafeHref", () => {
  it.each(["/", "/pricing", "/a/b?c=d#e", "#pricing", "https://example.com", "mailto:hi@example.com", "HTTPS://example.com", "MAILTO:hi@example.com", "mailto:sales@example.com?subject=Pricing question", "/search?q=two words"])(
    "allows %s",
    (href) => expect(isSafeHref(href)).toBe(true),
  );

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    " javascript:alert(1)",
    "/pricing ",
    " /pricing",
    "javascript :alert(1)",
    "java script:alert(1)",
    "\u00A0javascript:alert(1)",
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

describe("hrefKind", () => {
  it.each([
    ["https://example.com", "external"],
    ["HTTPS://example.com", "external"],
    ["mailto:hi@example.com", "mailto"],
    ["MAILTO:hi@example.com", "mailto"],
    ["/pricing", "internal"],
    ["#top", "internal"],
  ] as const)("classifies %s as %s", (href, kind) => {
    expect(hrefKind(href)).toBe(kind);
  });
});
