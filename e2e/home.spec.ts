import { expect, test } from "@playwright/test";

test("renders the CMS page and skips the unknown slider block", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(msg.text());
  });
  page.on("pageerror", (err) => problems.push(err.message));

  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pages built from data, not code");
  await expect(page.getByRole("heading", { name: "Simple pricing" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What editors say" })).toBeVisible();
  // 6 blocks in data.json, one is the unknown "slider": 5 sections, no placeholder in production.
  await expect(page.locator("main > section")).toHaveCount(5);
  await expect(page.getByTestId("block-diagnostic")).toHaveCount(0);

  await page.getByRole("link", { name: "See pricing" }).click();
  await expect(page).toHaveURL(/#pricing$/);

  // Covers CSP violations too: blocked scripts or styles are logged as console errors.
  expect(problems).toEqual([]);
});

test("sends security headers", async ({ request }) => {
  const response = await request.get("/");
  const headers = response.headers();

  expect(headers["content-security-policy"]).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).not.toContain("unsafe-eval");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("uses a new CSP nonce on every request", async ({ request }) => {
  const nonce = async () =>
    (await request.get("/")).headers()["content-security-policy"]?.match(/'nonce-([^']+)'/)?.[1];
  expect(await nonce()).not.toEqual(await nonce());
});
