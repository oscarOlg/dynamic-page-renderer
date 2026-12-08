# Test report

Proof that the app works in a local environment. This replaces the screen-recorded video: Playwright
drove a real browser against the Docker container and recorded what it saw.

| | |
|---|---|
| **Date** | 2026-12-08 |
| **Code** | `main` @ `cd87c35` (after PR #8) |
| **App under test** | Docker image built from `Dockerfile`, started with `compose.yaml` at http://localhost:3000 |
| **Browser** | Chromium (Playwright 1.63), mobile (Pixel 7) and desktop (1280×720) |
| **Result** | **All passed:** 146 unit tests, 8 end-to-end tests, Docker checks, CI |

## Videos

Recorded by Playwright during the `visitor journey` test (`e2e/journey.spec.ts`). The visitor loads the page,
uses "How it works" and "See pricing" to jump to those sections, sees the three plans, scrolls past
where the unknown `slider` block would be, and uses "Back to top".

| Desktop | Mobile |
|---|---|
| [journey-desktop.mp4](test-report/videos/journey-desktop.mp4) (11 s) | [journey-mobile.mp4](test-report/videos/journey-mobile.mp4) (11 s) |

## Screenshots

| Production (Docker), desktop | Production (Docker), mobile |
|---|---|
| ![Desktop](test-report/screenshots/production-desktop.png) | ![Mobile](test-report/screenshots/production-mobile.png) |

**The "AI twist" in action.** `data.json` asks for a `slider` component that doesn't exist. In production
(above) the block is skipped and the page renders normally. In development (`pnpm dev`) the same block shows
a notice for content editors:

![Unknown component placeholder in development](test-report/screenshots/development-unknown-block.png)

The server log records it in both modes:

```
[page-builder] Unknown component type { type: 'slider', index: '3' }
```

## End-to-end tests (Playwright)

8 passed, 0 failed, 0 flaky, 13.7 s. Full interactive report: [`test-report/html/index.html`](test-report/html/index.html)
(open it with `pnpm exec playwright show-report docs/test-report/html`). Raw results:
[`test-report/results.json`](test-report/results.json).

| Test | Mobile | Desktop |
|---|---|---|
| Renders the CMS page and skips the unknown `slider` block (HTTP 200, 5 sections, no console or CSP errors) | ✅ 0.7 s | ✅ 0.6 s |
| Sends security headers (CSP with nonce, `nosniff`, `DENY`, referrer policy, no `X-Powered-By`) | ✅ 0.1 s | ✅ 0.0 s |
| Uses a new CSP nonce on every request | ✅ 0.1 s | ✅ 0.0 s |
| Visitor journey: section links, pricing, mailto link, back to top (recorded) | ✅ 11.2 s | ✅ 11.0 s |

## Unit tests (Vitest)

`pnpm test:coverage`: **146 passed** in 8 files. The required "Unknown Component Type" suite is in
[`PageBuilder.test.tsx`](../src/components/page-builder/PageBuilder.test.tsx).

| Statements | Branches | Functions | Lines |
|---|---|---|---|
| 100% (127/127) | 96.33% (105/109) | 100% (33/33) | 100% (117/117) |

## Docker container checks

| Check | Result |
|---|---|
| Healthcheck | `healthy` |
| Runs as | `uid=1000(node)`, not root |
| Root filesystem | read-only (`touch /app/x` → "Read-only file system") |
| Linux capabilities | all dropped; `no-new-privileges` |
| Port | bound to `127.0.0.1:3000` only |
| Package managers in the image | none (only `node`) |
| Image size | 322 MB |

Response headers from the container (nonce shortened):

```
HTTP/1.1 200 OK
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
content-security-policy: default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic'; style-src 'self' 'nonce-…'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

## CI

The `CI` workflow passed on `main` @ `cd87c35`: lint, typecheck, unit tests with coverage, build,
`pnpm audit`, Grype image scan, e2e against the container, and gitleaks.

## Reproduce

```bash
docker compose up -d --build
pnpm install
pnpm exec playwright install --with-deps chromium   # first time only
pnpm test:coverage                                  # unit tests
pnpm test:e2e:report                                # e2e with videos + screenshots -> docs/test-report/
docker compose down
```

`test:e2e:report` writes the HTML and JSON reports to `docs/test-report/`. Playwright puts the raw videos in
`test-results/`; the MP4s here were converted with
`ffmpeg -i video.webm -c:v libx264 -pix_fmt yuv420p -crf 26 -movflags +faststart journey-desktop.mp4`.
