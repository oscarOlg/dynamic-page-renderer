# Prompt log

How the AI (Claude Code) was directed to build this project. Every prompt is captured verbatim by a
`UserPromptSubmit` hook in [`prompt-log/raw.md`](prompt-log/raw.md). This file is the curated version:
what was asked, what the AI produced, and what the human decided or changed.

**Tool:** Claude Code (cloud session) with the repo's `CLAUDE.md`, the `vercel-react-best-practices` skill
and the `ux-reviewer` subagent.

---

## 1. Planning

**Prompt (summary; full text in raw.md):** the challenge brief, plus: "We need to have extra care with
security practices. Let's do a plan first with what is needed for this project for review, testing and
security, agents, skills, and tools."

**AI output:** a plan covering stack, folder layout, PageBuilder design (Map registry, Zod validation per
block, unknown-type fallback, per-block error boundary), a security table, a test plan (unit + e2e
against the container), CI, Claude helpers and a build order. It asked three questions.

**Human decisions:**
- The brief says "Next.js/Vue/React". The AI flagged that "App Router" means Next.js and building all three
  would triple the work. **Decision: Next.js only.**
- Repo name `dynamic-page-renderer`: accepted.
- **Decision: capture prompts automatically** with a hook rather than only writing the log by hand.

## 2. Build

**Prompt:** "1. Yes, let's do Next.js 2. Repo name it's ok 3. Let's do the prompt capture"

**AI output (in order):**
1. Created the private repo and the prompt-capture hook (redacts emails and tokens). Tested it with a fake
   token before relying on it.
2. Scaffolded Next.js 16 + TypeScript strict + Tailwind v4 + Zod. Chose TypeScript 6.0 because
   `eslint-config-next` doesn't support TypeScript 7 yet.
3. Wrote `data.json` (6 blocks, one deliberately unknown `slider`), the block components with Zod
   schemas, the registry and `PageBuilder`.
4. Added the security layer: link allowlist, nonce CSP in `src/proxy.ts`, security headers, log sanitizing,
   ESLint bans on `dangerouslySetInnerHTML`/`javascript:` URLs.

**Issue the AI found while verifying, and fixed:**
- It deliberately registered a component that throws and ran a **production** build. The error boundary
  alone was not enough: React's server renderer returned **HTTP 500** and the page only recovered in the
  browser. Fix: wrap each block in `<Suspense>` as well, so the server finishes the page (HTTP 200) and the
  boundary catches the error on the client. The experiment was reverted; the behavior is covered by unit tests.

## 3. The AI twist: unit test suite for PageBuilder

**Instruction given to the AI (from the approved plan, test section):** generate a Vitest + Testing Library
suite for PageBuilder that proves an unknown component type (e.g. `slider`) does not crash the app, plus
missing/null `type`, wrong props, empty and non-array input, prototype-key types (`__proto__`,
`constructor`, `toString`), a component that throws, and `javascript:` URLs; enforce a coverage threshold.

**AI output:** [`PageBuilder.test.tsx`](../src/components/page-builder/PageBuilder.test.tsx) plus tests for the
URL allowlist, logging, the CMS loader, the blocks and the CSP. 75 tests, 100% line coverage of
`src/components`, `src/lib` and `src/proxy.ts`. "Unknown component type" cases:
- renders without throwing; known blocks before and after still render
- dev shows a placeholder naming the type; production renders nothing
- logs a warning with the type and index; several unknown types on one page; case-sensitive types
- prototype keys never resolve to a component
- a hostile type name (`<img onerror>`) is shown as text, and newlines can't forge log lines

## 4. Docker, e2e and CI

**AI output:** multi-stage `Dockerfile` (pinned base digest, standalone output, non-root, healthcheck),
hardened `compose.yaml`, Playwright e2e running against the container (mobile + desktop), GitHub Actions
(lint, typecheck, coverage, build, `pnpm audit`, image scan, e2e, gitleaks, CodeQL), Dependabot.

**Issue the e2e test caught:** a console 404 for `/favicon.ico`. Fix: added `src/app/icon.svg`.

---

<!-- Add new entries below: Prompt / AI output / Human decisions or changes. -->
