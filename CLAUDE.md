# Dynamic Page Renderer

Code challenge: a Next.js (App Router) page rendered from a mock headless-CMS response
(`src/content/data.json`) by a `PageBuilder` that maps each block's `type` to a component.
The repo is public at submission time: no secrets, no personal data.

## Commands
| Task | Command |
|---|---|
| Install | `pnpm install` |
| Dev server | `pnpm dev` (http://localhost:3000) |
| Everything CI runs (minus Docker) | `pnpm check` |
| Unit tests / coverage | `pnpm test` / `pnpm test:coverage` |
| Docker | `docker compose up --build` (http://localhost:3000) |
| E2E (app must be running) | `pnpm test:e2e`. In cloud sessions add `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium` |
| E2E report with videos | `pnpm test:e2e:report` → `docs/test-report/` (summarized in `docs/TEST_REPORT.md`) |

Node 24 (`.nvmrc`), pnpm 10 (`packageManager`).

## How it fits together
- `src/content/data.json`: the "CMS response". Keep one unknown block (`slider`) on purpose: it demonstrates the fallback.
- `src/lib/cms.ts`: `getPage()` validates the page envelope. Blocks stay `unknown`.
- `src/components/page-builder/PageBuilder.tsx`: validates each block on its own (envelope → registry lookup →
  props schema) and wraps each rendered block in `BlockErrorBoundary` + `Suspense`.
- `src/components/page-builder/registry.ts`: the `Map` of type → `defineBlock(schema, Component)`.
- `src/components/blocks/*`: one file per block, exporting its Zod schema and component.

### Adding a block type
1. Create `src/components/blocks/Thing.tsx` exporting `thingSchema` (use `z.strictObject` and the helpers in
   `src/lib/schema-helpers.ts`; every link uses `linkSchema`) and `Thing`.
2. Register it in `registry.ts`. 3. Add tests in `blocks.test.tsx`. 4. Use it in `data.json`.

## Security rules (do not relax without an ADR-style note in docs/SECURITY.md)
- Never use `dangerouslySetInnerHTML` (ESLint `react/no-danger` is an error).
- Every CMS href goes through `isSafeHref` (https, mailto, same-site paths, anchors only).
- The registry is a `Map`; never look up components on a plain object.
- CSP is nonce-based and set per request in `src/proxy.ts`; the page must stay dynamically rendered.
  Don't add inline scripts/styles or third-party origins without updating the CSP and its tests.
- CMS values that reach logs go through `sanitizeForLog`.
- Docker runs as the non-root `node` user on a read-only filesystem; keep the base image pinned by digest.

## Conventions
- TypeScript strict. Server Components by default; `"use client"` only where needed (the error boundary).
- Tailwind v4 tokens live in `src/app/globals.css` (`@theme`); no hex values in components. The one exception,
  the `theme-color` meta tag, uses `BRAND_COLOR` from `src/lib/theme.ts` (a test keeps it equal to `--color-brand`).
- List keys inside blocks use the item position: CMS text is not guaranteed to be unique.
- Sections get an `id` only from the optional `anchor` prop (set per block in `data.json`), never a hard-coded one,
  so two blocks of the same type can share a page. Block `id`s in the CMS may be strings or integers.
- Code that runs inside a Zod schema must not throw (a throw crashes the page instead of skipping the block).
- Tests sit next to the code (`*.test.ts(x)`), Vitest + Testing Library. Coverage thresholds are enforced.
- Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `ci:`, `chore:`).

## Prompt log
Every prompt is captured by the `UserPromptSubmit` hook (`.claude/hooks/log-prompt.mjs`) into
`docs/prompt-log/raw.md` (emails and token-like strings redacted). Curate the meaningful ones into
`docs/PROMPT_LOG.md` with what the AI produced and what the human changed or rejected.
Redaction is a safety net, not a guarantee: **review `raw.md` before every commit** (the repo is public).
The hook only runs in sessions whose project folder is this repo; otherwise add prompts by hand.

## Claude helpers
- Skill `vercel-react-best-practices` (vendored): when writing or reviewing React/Next.js code.
- Subagent `ux-reviewer`: screenshot-based UX/accessibility review of the running page.
- Built-in `/code-review` before pushing and `/security-review` before submitting.
