import { expect, test, type Page } from "@playwright/test";

// A visitor's walk through the page. In report mode (PW_REPORT=1) it slows down
// so the recorded video is easy to follow; in CI it runs at full speed.
const recording = !!process.env.PW_REPORT;
const pause = (page: Page, ms = 900) => (recording ? page.waitForTimeout(ms) : Promise.resolve());

test("visitor journey: read the page, jump to sections, reach the contact link", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pages built from data, not code");
  await pause(page, 1500);

  await test.step("'How it works' jumps to the features section", async () => {
    await page.getByRole("link", { name: "How it works" }).click();
    await expect(page).toHaveURL(/#features$/);
    await expect(page.getByRole("heading", { name: "How it works" })).toBeInViewport();
    await pause(page, 1500);
  });

  await test.step("'See pricing' jumps to the three plans", async () => {
    await page.goto("/");
    await pause(page, 600);
    await page.getByRole("link", { name: "See pricing" }).click();
    await expect(page).toHaveURL(/#pricing$/);
    await expect(page.getByRole("heading", { name: "Simple pricing" })).toBeInViewport();
    for (const plan of ["Starter", "Pro", "Enterprise"]) {
      await expect(page.getByRole("heading", { name: plan, exact: true })).toBeVisible();
    }
    await expect(page.getByText("$29")).toBeVisible();
    await pause(page, 1500);
  });

  await test.step("the unknown 'slider' block is skipped, the rest of the page still renders", async () => {
    await expect(page.getByTestId("block-diagnostic")).toHaveCount(0);
    const testimonials = page.getByRole("heading", { name: "What editors say" });
    await testimonials.scrollIntoViewIfNeeded();
    await expect(testimonials).toBeVisible();
    await pause(page, 1500);
  });

  await test.step("'Contact sales' is a mailto link that stays in the same tab", async () => {
    const contact = page.getByRole("link", { name: "Contact sales" });
    await expect(contact).toHaveAttribute("href", "mailto:sales@example.com?subject=Enterprise plan");
    await expect(contact).not.toHaveAttribute("target", /.*/);
  });

  await test.step("'Back to top' returns to the hero", async () => {
    const back = page.getByRole("link", { name: "Back to top" });
    await back.scrollIntoViewIfNeeded();
    await pause(page, 1200);
    await back.click();
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    await pause(page, 1200);
  });
});
