#!/usr/bin/env node
// UserPromptSubmit hook: appends every prompt sent to Claude Code to
// docs/prompt-log/raw.md, the raw evidence behind docs/PROMPT_LOG.md.
//
// Safety:
// - Redacts emails, phone numbers, JWTs, bearer tokens, API keys and private
//   keys before writing. It is a safety net, not a guarantee: review raw.md
//   before committing (the repo is public).
// - Never blocks the prompt: any error is swallowed and the hook exits 0.
import { appendFileSync, existsSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Order matters: specific token formats run before the generic "key: value" rule.
const REDACTIONS = [
  // Email addresses (but not retina asset names like "logo@2x.png")
  [
    /[A-Za-z0-9._%+-]+@(?![\w-]*\.(?:png|jpe?g|gif|svg|webp|avif|ico|bmp)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
    "[email redacted]",
  ],
  // JSON Web Tokens (header.payload.signature, base64url)
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[jwt redacted]"],
  // Authorization headers: "Authorization: Bearer abc123", "authorization: Basic dXNlcjpw"
  [/\b(Authorization:\s*)(Bearer|Basic|Token)\s+\S+/gi, "$1$2 [token redacted]"],
  // A bare "Bearer <token>": capitalised, 16+ token characters, at least one digit,
  // so prose such as "bearer of bad news" or "Bearer authentication" is left alone.
  [/\bBearer\s+(?=[A-Za-z._~+/-]*\d)[A-Za-z0-9._~+/-]{16,}=*/g, "Bearer [token redacted]"],
  // Common token prefixes (GitHub, OpenAI/Anthropic-style, Slack, AWS, Stripe)
  [/\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g, "[token redacted]"],
  [/\bsk-[A-Za-z0-9_-]{20,}\b/g, "[token redacted]"],
  [/\b[rs]k_(live|test)_[A-Za-z0-9]{10,}\b/g, "[token redacted]"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g, "[token redacted]"],
  [/\bAKIA[0-9A-Z]{16}\b/g, "[token redacted]"],
  // Private key blocks
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[private key redacted]"],
  // "password is hunter2", "api key: abc", "token=abc"
  [/\b(api[_ -]?key|secret|password|passwd|pwd|token)(\s+is\s+|\s*[:=]\s*)\S+/gi, "$1$2[redacted]"],
  // Phone numbers: +52 656 123 4567, (915) 555-0100, 915.555.0100
  [/(?<![\w.-])(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?![\w.-])/g, "[phone redacted]"],
];

export function redact(text) {
  return REDACTIONS.reduce((out, [re, replacement]) => out.replace(re, replacement), text);
}

async function main() {
  let input = "";
  for await (const chunk of process.stdin) input += chunk;

  const event = JSON.parse(input);
  const prompt = typeof event.prompt === "string" ? event.prompt.trim() : "";
  if (!prompt) return;

  const root = process.env.CLAUDE_PROJECT_DIR || event.cwd || process.cwd();
  const file = join(root, "docs", "prompt-log", "raw.md");
  if (!existsSync(file)) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, "# Raw prompt log\n\nCaptured automatically by `.claude/hooks/log-prompt.mjs`.\n");
  }

  const stamp = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  const quoted = redact(prompt)
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
  appendFileSync(file, `\n## ${stamp}\n\n${quoted}\n`);
}

// Run only when executed as the hook, not when imported by the tests.
const isEntryPoint = (() => {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1] ?? "");
  } catch {
    return false;
  }
})();

if (isEntryPoint) {
  main().catch(() => {}).finally(() => process.exit(0));
}
