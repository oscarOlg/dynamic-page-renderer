# Dynamic Page Renderer

A Next.js 16 (App Router) page rendered entirely from a mock headless-CMS response.
A `PageBuilder` walks the block list in [`data.json`](src/content/data.json) and renders the matching
component for each `type`. Blocks it doesn't know (like the `slider` in the data) are skipped. The page
doesn't crash.

Built with Claude Code. See the **[prompt log](docs/PROMPT_LOG.md)**.

## Demo video and test results

The app was recorded running locally in Docker by Playwright (a browser automation tool), which clicked
through the page like a visitor. Everything is in the repo:

| What | Where |
|---|---|
| 🎬 **Demo video, desktop** (11 s) | [`docs/test-report/videos/journey-desktop.mp4`](docs/test-report/videos/journey-desktop.mp4) |
| 🎬 **Demo video, mobile** (11 s) | [`docs/test-report/videos/journey-mobile.mp4`](docs/test-report/videos/journey-mobile.mp4) |
| 📄 **Test report**: summary of all results, with screenshots | [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) |
| 🧪 **Playwright HTML report**: every e2e test, step and video | [`docs/test-report/html/index.html`](docs/test-report/html/index.html) |
| 📊 **Playwright raw results** (JSON) | [`docs/test-report/results.json`](docs/test-report/results.json) |
| 🖼️ **Screenshots** (desktop, mobile, unknown-block notice) | [`docs/test-report/screenshots/`](docs/test-report/screenshots/) |
| 🔁 **Latest CI run's report** | GitHub → **Actions** → **CI** → latest run → **Artifacts** → `playwright-report` |

How to open them:
- **Videos:** click the link. If GitHub doesn't play it in the page, use **View raw** or the download button.
- **HTML report:** GitHub shows the source, not the page. Clone the repo and run
  `pnpm exec playwright show-report docs/test-report/html`, or download the folder and open `index.html`.

Results: **146 unit tests** (100% line coverage) and **8 end-to-end tests** passed on mobile and desktop
against the Docker container.

![The page rendered from data.json, desktop](docs/test-report/screenshots/production-desktop.png)

## Run it

With Docker (recommended):

```bash
docker compose up --build
# open http://localhost:3000
```

Without Docker (Node 24, pnpm 10):

```bash
pnpm install
pnpm dev          # http://localhost:3000, shows a placeholder for unknown blocks
```

## Test it

```bash
pnpm test             # unit tests (Vitest + Testing Library)
pnpm test:coverage    # with coverage thresholds
pnpm check            # lint + typecheck + test + build

docker compose up -d --build
pnpm exec playwright install chromium   # first time only
pnpm test:e2e         # e2e against the running container
pnpm test:e2e:report  # same, plus videos, screenshots and HTML report in docs/test-report/
```

## How it works

```
data.json ──► getPage() ──► <PageBuilder blocks>
                 │               │ for each block:
        validates page shape     ├─ envelope ok?      no ─► skip (invalid-block)
                                 ├─ type in registry? no ─► skip (unknown-type)
                                 ├─ props match schema? no ─► skip (invalid-props)
                                 └─ <ErrorBoundary><Suspense><Component/></Suspense></ErrorBoundary>
                                                     throws ─► skip (render-error)
```

Skipped blocks are logged on the server. In development they show a dashed placeholder; in production
they render nothing.

| Path | What it is |
|---|---|
| `src/content/data.json` | Mock CMS response: page meta + `blocks` array |
| `src/components/page-builder/` | `PageBuilder`, registry, error boundary, tests |
| `src/components/blocks/` | Hero, Features, Pricing, Testimonials, CTA (each with a Zod schema) |
| `src/lib/` | CMS loader, URL allowlist, safe logging |
| `src/proxy.ts` | Per-request nonce Content-Security-Policy |
| `e2e/` | Playwright tests run against the Docker container |

## Security

The CMS response is treated as untrusted input. Highlights: per-block validation, a `Map` registry
(no prototype-key lookups), link allowlist, nonce-based CSP, a hardened non-root read-only container, and
CI with dependency audit, image scanning, secret scanning and CodeQL. Details: [docs/SECURITY.md](docs/SECURITY.md).
