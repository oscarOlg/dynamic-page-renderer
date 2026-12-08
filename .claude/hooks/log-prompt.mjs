#!/usr/bin/env node
// UserPromptSubmit hook: appends every prompt sent to Claude Code to
// docs/prompt-log/raw.md, the raw evidence behind docs/PROMPT_LOG.md.
//
// Safety:
// - Redacts emails and strings that look like API keys/tokens before writing.
// - Never blocks the prompt: any error is swallowed and the hook exits 0.
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const REDACTIONS = [
  // Email addresses
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email redacted]"],
  // Common token prefixes (GitHub, OpenAI/Anthropic-style, Slack, AWS)
  [/\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g, "[token redacted]"],
  [/\bsk-[A-Za-z0-9_-]{20,}\b/g, "[token redacted]"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g, "[token redacted]"],
  [/\bAKIA[0-9A-Z]{16}\b/g, "[token redacted]"],
  // Generic "key=value" secrets
  [/\b(api[_-]?key|secret|password|token)\s*[:=]\s*\S+/gi, "$1=[redacted]"],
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

main().catch(() => {}).finally(() => process.exit(0));
