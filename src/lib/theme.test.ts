// @vitest-environment node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BRAND_COLOR } from "./theme";

describe("BRAND_COLOR", () => {
  it("matches the --color-brand token in globals.css", () => {
    const css = readFileSync(fileURLToPath(new URL("../app/globals.css", import.meta.url)), "utf8");
    const token = css.match(/--color-brand:\s*(#[0-9a-fA-F]{3,8});/)?.[1];
    expect(token?.toLowerCase()).toBe(BRAND_COLOR.toLowerCase());
  });
});
