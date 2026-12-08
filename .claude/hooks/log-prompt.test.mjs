// @vitest-environment node
import { describe, expect, it } from "vitest";
import { redact } from "./log-prompt.mjs";

describe("redact", () => {
  it.each([
    ["email", "write to me@example.com please", "me@example.com"],
    ["bearer token", "Authorization: Bearer abc123def456ghi789", "abc123def456ghi789"],
    ["JWT", "token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig_nature-x", "eyJhbGciOiJIUzI1NiJ9"],
    ["GitHub token", "ghp_aaaaaaaaaaaaaaaaaaaaaaaaa", "ghp_"],
    ["sk- key", "key sk-ant-abcdefghijklmnopqrstuv", "sk-ant"],
    ["Stripe key", "sk_live_abcdefghij1234", "sk_live_"],
    ["AWS key", "AKIAABCDEFGHIJKLMNOP", "AKIA"],
    ["password phrase", "the password is hunter2", "hunter2"],
    ["key=value", "api_key=abc123", "abc123"],
    ["international phone", "call +52 656 123 4567", "656 123 4567"],
    ["US phone", "call (915) 555-0100", "555-0100"],
    ["private key", "-----BEGIN RSA PRIVATE KEY-----\nMIIE\n-----END RSA PRIVATE KEY-----", "MIIE"],
  ])("redacts a %s", (_label, input, secret) => {
    expect(redact(input)).not.toContain(secret);
  });

  it.each(["Next.js 16.5.1", "2026-12-08T15:13:43Z", "75 tests, 100% coverage", "port 3000"])(
    "keeps ordinary text intact: %s",
    (text) => expect(redact(text)).toBe(text),
  );
});
