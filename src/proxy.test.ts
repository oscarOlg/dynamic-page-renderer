// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { buildCsp, proxy } from "./proxy";

describe("buildCsp", () => {
  it("locks scripts to the nonce in production", () => {
    const csp = buildCsp("abc", false);
    expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).toContain("style-src 'self' 'nonce-abc'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("relaxes only what Next.js dev tooling needs in development", () => {
    const csp = buildCsp("abc", true);
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
  });
});

describe("proxy", () => {
  it("sets a CSP with a fresh nonce on every response", () => {
    const first = proxy(new NextRequest("http://localhost/")).headers.get("Content-Security-Policy");
    const second = proxy(new NextRequest("http://localhost/")).headers.get("Content-Security-Policy");
    expect(first).toMatch(/'nonce-[A-Za-z0-9+/=]+'/);
    expect(first).not.toEqual(second);
  });
});
