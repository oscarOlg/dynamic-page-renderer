import { defineConfig, devices } from "@playwright/test";

// E2E runs against an already running app, normally the Docker container:
//   docker compose up -d --build && pnpm test:e2e
const baseURL = process.env.BASE_URL ?? "http://localhost:3000";

// Report mode (pnpm test:e2e:report): record a video and screenshots of every test
// and write an HTML + JSON report to docs/test-report/ so the results can be committed.
const recording = !!process.env.PW_REPORT;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: recording
    ? [
        ["list"],
        ["html", { outputFolder: "docs/test-report/html", open: "never" }],
        ["json", { outputFile: "docs/test-report/results.json" }],
      ]
    : process.env.CI
      ? [["github"], ["html", { open: "never" }]]
      : "list",
  use: {
    baseURL,
    trace: "off",
    video: recording ? "on" : "off",
    screenshot: recording ? "on" : "off",
    // Optional: point at a preinstalled Chromium (e.g. PW_CHROMIUM_PATH=/opt/pw-browsers/chromium).
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
});
