# Security notes

The CMS response is treated as **untrusted input**, as it would be from a real headless CMS
(an editor's mistake or a compromised CMS account should not be able to break or hijack the site).

| Threat | Mitigation | Where |
|---|---|---|
| Unknown / malformed blocks crash the page | Each block validated on its own; unknown types and bad props are skipped and logged | `PageBuilder.tsx` |
| A component throws while rendering | Per-block error boundary + `Suspense`, so server rendering still returns 200 | `BlockErrorBoundary.tsx` |
| Prototype keys as block types (`__proto__`, `constructor`) | Registry is a `Map`, not an object | `registry.ts` |
| XSS through content | React escaping only; `dangerouslySetInnerHTML` banned by lint | `eslint.config.mjs` |
| XSS / phishing through links (`javascript:`, `data:`, `//evil`) | `isSafeHref` allowlist: https, mailto, same-site paths, anchors | `src/lib/safe-url.ts` |
| Reverse tabnabbing | External links get `rel="noopener noreferrer"` | `SmartLink.tsx` |
| Oversized / unexpected props | `z.strictObject` + length limits on every field | `src/components/blocks/*` |
| Script injection | Nonce-based CSP with `strict-dynamic`, fresh nonce per request, no `unsafe-eval`/`unsafe-inline` in production | `src/proxy.ts` |
| Clickjacking, MIME sniffing, referrer leaks | `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP; `X-Powered-By` removed | `next.config.ts` |
| Log injection | CMS values sanitized (control chars stripped, length capped) before logging | `src/lib/log.ts` |
| Vulnerable dependencies | Lockfile, `pnpm audit` in CI, Dependabot (npm, actions, Docker); pnpm 10 blocks dependency install scripts by default | `.github/` |
| Leaked secrets | No env vars needed; `.env*` ignored by git and Docker; gitleaks in CI | `.github/workflows/ci.yml` |
| Container compromise | Multi-stage build, base image pinned by digest, standalone output only, no npm/corepack/yarn at runtime, non-root user, read-only root FS, all capabilities dropped, `no-new-privileges`, memory/pid limits, port bound to 127.0.0.1 | `Dockerfile`, `compose.yaml` |
| Vulnerable OS packages in the image | Grype scan fails CI on fixable HIGH/CRITICAL | `.github/workflows/ci.yml` |
| Code-level issues | CodeQL `security-extended` (runs once the repo is public) | `.github/workflows/codeql.yml` |

## Known trade-offs
- The page is rendered per request (not static) so each response carries a fresh CSP nonce.
- No HSTS / `upgrade-insecure-requests`: the demo is served over plain HTTP on localhost. Add both behind TLS.
- GitHub Actions are pinned to major tags (kept current by Dependabot). Pinning to commit SHAs is stricter.
