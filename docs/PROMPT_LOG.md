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

## 5. Code review

**Prompt:** `/code-review` (Claude Code's built-in review command).

**AI output:** 10 findings: 4 important, 6 nits. See section 7.

## 6. Pull request and CI

**Prompt:** "Open a PR into main to run CI"

**AI output:** created `main` with an empty first commit, merged it into the work branch and opened the PR.
The first CI run failed twice. The AI fixed both:
- **Image scan:** it flagged HIGH advisories in `tar`, bundled inside npm in the Node base image. The app never
  uses npm at runtime, so npm, corepack and yarn are removed from the final image.
- **Secret scan:** `gitleaks-action` crashes when the PR's first commit is the repo root. It was replaced
  with the pinned gitleaks CLI image scanning the full history.

**Human change:** switched the repo's default branch to `main`. Dependabot had already opened PRs against the
old default branch.

## 7. Fixing the review findings

**Prompt:** "Let's fix all 10 code review points."

**AI output:** every finding fixed, each with a test (114 tests, 100% line coverage):
1. Prices are no longer rounded: `$9.99`, `$19.50`.
2. List keys use the item position, so duplicate CMS text doesn't collide.
3. Link type is decided from the parsed protocol, so `HTTPS://…` is external.
4. The log sanitizer also strips C1 controls and U+2028/U+2029.
5. Props-validation logs keep every failing field (up to 10 issues).
6. Truncation counts code points, so emoji are never split.
7. `mailto:` links no longer open a blank tab.
8. The pricing grid adapts to 1–4 plans.
9. Hook redaction covers JWTs, bearer tokens, phones, private keys and "password is …" phrasing, with tests.
10. `themeColor` comes from one constant that a test keeps equal to the CSS token.

**Found along the way:** the first attempt at fix 4 wrote real U+2028/U+2029 characters into the regex
instead of `\u2028` escapes. They are line terminators in JavaScript, so the file didn't parse. The tests
caught it and the characters were replaced with escapes.

## 8. Security review

**Prompt:** "While we wait for the CI, let's do a /security-review"

**AI output:** a review of the full codebase. No high or medium findings. The report covers the CMS content
path, link checking, the CSP, logging, the prompt hook, the CI workflows and Docker.

**Found while waiting for CI:** the secret scan flagged the fake AWS and Stripe tokens in the new
redaction tests. The tests now build them at runtime, and `.gitleaksignore` lists the two fixtures already
in history.

## 9. Final code review after merging

**Human:** merged PR #6 and closed the Dependabot PRs aimed at the old default branch.

**Prompt:** "I merged the Pr, let's do a quick last /code-review", then "Fix all six on a new branch"

**AI output:** 6 findings (2 important), all fixed with tests (146 tests):
1. Prices are checked against the currency's decimal places (`19.999` USD or `9.5` JPY is rejected), so the page
   never shows a rounded price.
2. Numeric block ids (Strapi style) are accepted. Before, those blocks were silently dropped.
3. Sections no longer hard-code `id="features"` / `id="pricing"`. An optional `anchor` prop per block sets the id.
4. Prompt-log redaction no longer mangles prose ("basic authentication") or asset names (`hero@2x.png`).
5. The log helper never throws on circular objects or BigInt.
6. Links with inner spaces (`mailto:…?subject=Enterprise plan`) are accepted; spaces at either end are still rejected.

**Caught by an existing test:** the first version of fix 1 threw on an invalid currency code
inside schema validation. In the real page that would have crashed the render instead of skipping the
block. It now reports a normal validation error.

<!-- Add new entries below: Prompt / AI output / Human decisions or changes. -->
