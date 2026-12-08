// @vitest-environment node
import { describe, expect, it } from "vitest";
import { redact } from "./log-prompt.mjs";

// Fake credentials are assembled at runtime so secret scanners don't flag this file.
const fake = (...parts) => parts.join("");

describe("redact", () => {
  it.each([
    ["email", "write to me@example.com please", "me@example.com"],
    ["Authorization header", "Authorization: Bearer abc123def456ghi789", "abc123def456ghi789"],
    ["Basic auth header", "authorization: Basic dXNlcjpwYXNz", "dXNlcjpwYXNz"],
    ["bare bearer token", "use Bearer abc123def456ghi789jkl", "abc123def456ghi789jkl"],
    ["JWT", "token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig_nature-x", "eyJhbGciOiJIUzI1NiJ9"],
    ["GitHub token", fake("ghp_", "a".repeat(25)), "aaaaaaaaaaaaaaaaaaaaaaaaa"],
    ["sk- key", "key sk-ant-abcdefghijklmnopqrstuv", "sk-ant"],
    ["Stripe key", fake("sk_", "live_", "abcdefghij1234"), "abcdefghij1234"],
    ["AWS key", fake("AKIA", "ABCDEFGHIJKLMNOP"), "ABCDEFGHIJKLMNOP"],
    ["password phrase", "the password is hunter2", "hunter2"],
    ["key=value", "api_key=abc123", "abc123"],
    ["international phone", "call +52 656 123 4567", "656 123 4567"],
    ["US phone", "call (915) 555-0100", "555-0100"],
    ["private key", "-----BEGIN RSA PRIVATE KEY-----\nMIIE\n-----END RSA PRIVATE KEY-----", "MIIE"],
  ])("redacts a %s", (_label, input, secret) => {
    expect(redact(input)).not.toContain(secret);
  });

  it.each([
    "Next.js 16.5.1",
    "2026-12-08T15:13:43Z",
    "75 tests, 100% coverage",
    "port 3000",
    "add basic authentication to the form",
    "the bearer of bad news",
    "Bearer authentication scheme",
    "use hero@2x.png and logo@3x.webp",
  ])(
    "keeps ordinary text intact: %s",
    (text) => expect(redact(text)).toBe(text),
  );
});
