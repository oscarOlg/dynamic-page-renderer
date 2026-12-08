# AI-Augmented "Prompt Log" (Frontend Edition)

**Candidate Name:** [Your Name]
**Role:** Senior Frontend Engineer
**Tool(s) Used:** Claude Code (Anthropic), running in a cloud session with access to this GitHub repo, a shell,
Docker and Playwright. Built-in `/code-review` and `/security-review` commands, plus a prompt-capture hook.

Every prompt is captured verbatim in [`prompt-log/raw.md`](prompt-log/raw.md). The detailed narrative is in
[`PROMPT_LOG.md`](PROMPT_LOG.md), and the proof that it runs is in [`TEST_REPORT.md`](TEST_REPORT.md).

---

## 1. The Strategy (Architecture & Data Flow)

Before writing code, I asked the AI for a **plan only** (stack, testing, security, tooling) and reviewed it.
The design I approved:

- **Framework:** the brief says "Next.js/Vue/React (App Router)". App Router is Next.js, so I chose **Next.js only**
  rather than building three versions. TypeScript strict, Server Components by default.
- **Data:** `src/content/data.json` mimics a headless-CMS response: page metadata plus a `blocks` array of
  `{ id, type, props }`. It deliberately contains a `slider` block with no component, so the "unknown type" path is
  exercised on the real page, not only in tests.
- **PageBuilder:** a **registry** (`Map<type, { schema, component }>`) instead of a `switch`. Adding a block
  means adding one registry entry, and a `Map` can't be tricked by CMS types like `__proto__` or `constructor` the
  way a plain-object lookup can.
- **Treat the CMS as untrusted input:** each block is validated **on its own** with Zod (envelope, then
  registry lookup, then props schema), so one bad block is skipped and logged instead of breaking the page.
  Each rendered block sits in its own error boundary.
- **Security from the start:** no `dangerouslySetInnerHTML` (enforced by ESLint), an allowlist for every
  CMS link, a nonce-based Content-Security-Policy, and a hardened non-root, read-only Docker container.
- **Verification:** unit tests (Vitest + Testing Library), Playwright e2e against the **Docker container**, and
  CI running lint, typecheck, tests, build, dependency audit, image vulnerability scan and secret scan.
- **Traceability:** a hook that captures every prompt, so this log is based on what was actually asked.

## 2. The Prompt Chain (Execution)

| Step | Your Prompt (What you asked) | AI Response Analysis (What it gave you) | Action Taken (Did you accept, reject, or edit?) |
|---|---|---|---|
| **01** | *"Need help with setting up a new repo… [challenge brief]… We need to have extra care with security practices. Let's do a plan first with what is needed for this project for review, testing and security, agents, skills, and tools."* | A full plan: architecture, security table, test plan, CI and Docker, Claude helpers. It pointed out that "App Router" means Next.js and that building Next.js, Vue and React versions would triple the work. It asked 3 questions. | **Edited the plan.** I narrowed the scope to Next.js only, approved the repo name and asked for automatic prompt capture: *"1. Yes, let's do Next.js 2. Repo name it's ok 3. Let's do the prompt capture"*. |
| **02** | *(The approval above, which started the build.)* | Repo, PageBuilder, 5 blocks, Zod schemas, CSP proxy, Docker, CI and 75 unit tests. **Critical moment:** while verifying a *production* build with a component that throws on purpose, it found that the error boundary alone returned **HTTP 500**, because React error boundaries don't catch errors during server rendering. The e2e run also caught a favicon 404. | **Accepted the fix:** each block is wrapped in `<Suspense>` as well, so the server returns 200 and the boundary catches the error in the browser. A real bug found by testing the production build, not just unit tests. |
| **03** | *`/code-review`*, then *"Let's fix all 10 code review points."* | 10 findings in its own code, 4 important: prices rounded (`9.99` shown as `$10`); duplicate React keys from CMS text; `isExternalHref` was case-sensitive, so `HTTPS://evil` links lost `rel="noopener"`; the log sanitizer missed C1 and U+2028 characters (log forging). | **Required all 10 fixed, each with a test.** While fixing them the AI **broke compilation** by writing real U+2028 characters into a regex. The tests caught it before commit. |
| **04** | *"Open a PR into main to run CI"* | CI failed twice: (a) the image scanner found HIGH vulnerabilities in `tar` bundled inside npm in the Node base image; (b) the gitleaks action crashes when a PR's first commit is the repo root. | **Accepted the fixes:** npm, corepack and yarn removed from the runtime image (the app doesn't need them); gitleaks run as a pinned CLI image. I changed the default branch to `main` and closed the stale Dependabot PRs myself. |
| **05** | *"While we wait for the CI, let's do a /security-review"* | No high or medium vulnerabilities. Meanwhile the **secret scanner flagged fake AWS and Stripe tokens** that the AI had written into its own redaction tests. | **Accepted.** Fake tokens are now assembled at runtime, and the existing history is fingerprinted in `.gitleaksignore`. I didn't relax the scanner. |
| **06** | *"I merged the Pr, let's do a quick last /code-review"*, then *"Fix all six on a new branch"* | 6 more findings, including: prices with more decimals than the currency allows were still rounded (`19.999` USD as `$20`); numeric CMS ids (Strapi style) silently dropped blocks; hard-coded section ids would duplicate. **Critical moment:** its first fix for prices **threw inside schema validation** on an invalid currency code, which would crash the page instead of skipping the block. An existing test caught it. | **Required a follow-up PR with tests for each.** The currency check now reports a validation error instead of throwing. 146 tests, CI green, merged. |

## 3. The "Glass Box" Validation (Quality Control)

**Code Block:** `src/components/page-builder/PageBuilder.tsx`

```tsx
const blockEnvelopeSchema = z.object({
  id: z.union([z.string().min(1).max(100), z.number().int().nonnegative()]).optional(),
  type: z.string().min(1).max(100),
  props: z.unknown().optional(),
});

export function PageBuilder({
  blocks,
  registry = blockRegistry,
  showDiagnostics = process.env.NODE_ENV !== "production",
}: PageBuilderProps) {
  if (!Array.isArray(blocks)) {
    warn("Expected an array of blocks", { received: typeof blocks });
    return null;
  }

  return (
    <>
      {blocks.map((raw, index) => {
        const envelope = blockEnvelopeSchema.safeParse(raw);
        if (!envelope.success) {
          warn("Skipping invalid block", { index });
          return showDiagnostics ? <BlockDiagnostic key={`invalid-${index}`} reason="invalid-block" /> : null;
        }

        const { id, type, props } = envelope.data;
        const key = `${id ?? type}-${index}`;
        const definition = registry.get(type);

        if (!definition) {
          warn("Unknown component type", { type, index });
          return showDiagnostics ? <BlockDiagnostic key={key} reason="unknown-type" type={type} /> : null;
        }

        const parsed = definition.schema.safeParse(props ?? {});
        if (!parsed.success) {
          const issues = parsed.error.issues
            .slice(0, MAX_LOGGED_ISSUES)
            .map((issue) => `${issue.path.map(String).join(".") || "(root)"}: ${issue.message}`)
            .join("; ");
          warn("Invalid props", { type, index, issues }, 1000);
          return showDiagnostics ? <BlockDiagnostic key={key} reason="invalid-props" type={type} /> : null;
        }

        const Block = definition.component;
        return (
          <BlockErrorBoundary key={key} blockType={type} showDiagnostics={showDiagnostics}>
            <Suspense fallback={null}>
              <Block {...(parsed.data as Record<string, unknown>)} />
            </Suspense>
          </BlockErrorBoundary>
        );
      })}
    </>
  );
}
```

**Your Explanation:**

`PageBuilder` is a Server Component that turns an untrusted array into React elements. Each block goes
through a **four-gate pipeline**. A block that fails any gate is skipped on its own: it is logged, shows a dashed
notice in development, and renders `null` in production. The rest of the page always renders.

1. **Input shape.** `blocks` is typed `unknown` on purpose. If the CMS sends something other than an array,
   the component logs and renders nothing instead of crashing on `.map`.
2. **Envelope gate.** `blockEnvelopeSchema.safeParse(raw)` checks only the structure every block must have: a
   `type` string of 1–100 characters, an optional string or integer `id`, and `props` left as `unknown`. `safeParse`
   returns `{ success, data | error }` instead of throwing, which keeps the `map` going. This rejects `null`,
   strings, numbers and blocks without a type.
3. **Registry gate (the "unknown component" requirement).** `registry.get(type)` looks the type up in a
   `Map`. For `"slider"` it returns `undefined`, so the block is skipped. Using a `Map` instead of an object literal
   matters: `components["constructor"]` on a plain object returns `Object`'s constructor (truthy), and React would try
   to render it. `Map.get("constructor")` returns `undefined`. Tests cover `__proto__`, `constructor`, `toString`,
   `hasOwnProperty` and `valueOf`.
4. **Props gate.** Each registry entry pairs a component with **its own** Zod schema (`defineBlock(schema,
   Component)` types the component's props as the schema's output). Schemas use `z.strictObject` (unknown keys like
   `onClick` are rejected), length limits and a URL allowlist. Only `parsed.data`, the validated and normalized
   copy, is spread into the component, never the raw CMS object. The error log keeps up to 10 issues so editors can
   see which fields failed.
5. **Render gate.** `BlockErrorBoundary` (a small client class component) catches errors thrown while the block
   renders. The `<Suspense>` inside it is the non-obvious part, and it came out of testing (step 02): React error
   boundaries don't catch errors during server-side rendering, so without it one throwing block made the whole
   response an HTTP 500. With `Suspense`, the server streams the rest of the page with status 200 and leaves that one
   boundary for the client, where the error boundary catches it.

**Keys:** `${id ?? type}-${index}` is unique even when the CMS repeats ids, which avoids React key collisions. Each
block is validated once per render, a linear pass that is negligible for a page of blocks.

**Why I kept it:** it meets the brief (iterate and render the right component) and makes the failure modes
explicit and testable. `PageBuilder.test.tsx` has a case for every gate, including the required
"Unknown Component Type" suite.

## 4. The Security & Integrity Check (Security & Accuracy)

**Did the AI commit any of these common sins?**

- [x] **No Hallucinations:** no invented APIs or packages. Versions were checked against the npm registry; for
  example, it chose TypeScript 6.0 because `eslint-config-next` doesn't support TypeScript 7.
- [x] **Syntax Error:** twice. A test file containing JSX was named `.ts` (parse failure), and a log-sanitizer
  regex contained *real* U+2028/U+2029 characters, which are line terminators in JavaScript, so the file didn't
  parse ("Unterminated regular expression").
- [x] **Logic Error:** several, all caught by verification, reviews or tests: the error boundary alone gave an
  HTTP 500 on server render; prices were rounded (`maximumFractionDigits: 0`); duplicate React keys; `mailto:` links
  opened a blank tab; numeric CMS ids dropped blocks; a validation helper threw instead of returning an error.
- [x] **Security Risk:** no `dangerouslySetInnerHTML` (banned by an ESLint rule from day one), but:
  - **Reverse tabnabbing:** a case-sensitive check meant `HTTPS://…` links rendered without `rel="noopener noreferrer"`.
  - **Log forging:** the sanitizer missed C1 controls and U+2028, so a crafted CMS `type` could forge log lines.
  - **Secret exposure risk:** the prompt-capture hook writes prompts into a **public** repo, and its first redaction
    missed bearer tokens, JWTs and private keys.
  - **Fake credentials in source:** test fixtures shaped like real AWS and Stripe keys were committed, and the CI
    secret scanner flagged them.
  - **Vulnerable image contents:** the runtime image shipped npm with a vulnerable bundled `tar`, flagged by the
    image scanner.

**Detail:**

> The most instructive catch: the AI's own `/code-review` found that `isExternalHref()` compared
> `href.startsWith("https:")` while the allowlist (`isSafeHref`) parsed the URL with `new URL()`, which lowercases
> the scheme. So `HTTPS://evil.example` **passed the allowlist** but was **classified as internal** and
> rendered through `next/link` **without** `target`/`rel`. I required it fixed: both checks now use the same parsed
> protocol (`hrefKind()`), with tests for uppercase schemes.
>
> On the prompt log: I chose to capture prompts automatically, which puts user text into a public repo. After the
> review flagged weak redaction, the hook now redacts emails, phone numbers, JWTs, bearer tokens, API keys and private
> keys, with tests. The rule in `CLAUDE.md` is to review `raw.md` before every commit, and gitleaks scans the full git
> history in CI.
>
> Process safeguards: every AI change went through a PR with CI (lint, typecheck, 146 unit tests, build,
> `pnpm audit`, Grype image scan, Playwright e2e against the container, gitleaks), plus two `/code-review` rounds
> and one `/security-review`. All 16 review findings were fixed with tests. None were dismissed.
