import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageBuilder } from "@/components/page-builder/PageBuilder";
import { blockRegistry } from "@/components/page-builder/registry";
import { getPage } from "./cms";

afterEach(() => vi.restoreAllMocks());

describe("getPage", () => {
  it("loads and validates the mock CMS response (data.json)", async () => {
    const page = await getPage();
    expect(page.page.slug).toBe("home");
    expect(page.blocks.length).toBeGreaterThan(0);
  });

  it("rejects a response with the wrong shape", async () => {
    await expect(getPage({ blocks: "nope" })).rejects.toThrow();
    await expect(getPage(null)).rejects.toThrow();
  });
});

describe("data.json content", () => {
  it("has valid props for every registered block type it uses", async () => {
    const { blocks } = await getPage();
    for (const block of blocks as { type: string; props: unknown }[]) {
      const definition = blockRegistry.get(block.type);
      if (!definition) continue; // the deliberate unknown "slider" demo block
      const result = definition.schema.safeParse(block.props);
      expect(result.success, `${block.type}: ${JSON.stringify(result.error?.issues)}`).toBe(true);
    }
  });

  it("includes exactly one deliberately unknown block (the slider demo)", async () => {
    const { blocks } = await getPage();
    const unknown = (blocks as { type: string }[]).filter((b) => !blockRegistry.has(b.type));
    expect(unknown.map((b) => b.type)).toEqual(["slider"]);
  });

  it("renders the whole page without crashing", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { blocks } = await getPage();
    const { container } = render(<PageBuilder blocks={blocks} showDiagnostics={false} />);
    expect(container.querySelectorAll("section")).toHaveLength(blocks.length - 1);
  });
});
