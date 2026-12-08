import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { z } from "zod";
import { PageBuilder } from "./PageBuilder";
import { defineBlock, type BlockRegistry } from "./types";

// A small test registry keeps these tests independent of the real blocks' markup.
function Title({ text }: { text: string }) {
  return <h2>{text}</h2>;
}
function Exploding(): never {
  throw new Error("kaboom");
}

const registry: BlockRegistry = new Map([
  ["title", defineBlock(z.strictObject({ text: z.string().min(1) }), Title)],
  ["exploding", defineBlock(z.object({}), Exploding)],
]);

const title = (text: string, id?: string) => ({ id, type: "title", props: { text } });

let warnSpy: MockInstance<typeof console.warn>;
let errorSpy: MockInstance<typeof console.error>;

beforeEach(() => {
  warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  // React logs caught render errors to console.error; keep test output clean.
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

function renderBlocks(blocks: unknown, showDiagnostics = true) {
  return render(<PageBuilder blocks={blocks} registry={registry} showDiagnostics={showDiagnostics} />);
}

describe("PageBuilder: known components", () => {
  it("renders every known block in the order the CMS sent them", () => {
    renderBlocks([title("First", "a"), title("Second", "b"), title("Third", "c")]);

    const headings = screen.getAllByRole("heading").map((h) => h.textContent);
    expect(headings).toEqual(["First", "Second", "Third"]);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("renders nothing for an empty block list", () => {
    const { container } = renderBlocks([]);
    expect(container).toBeEmptyDOMElement();
  });

  it("accepts duplicate ids without dropping blocks", () => {
    renderBlocks([title("One", "same"), title("Two", "same")]);
    expect(screen.getAllByRole("heading")).toHaveLength(2);
  });

  it("accepts numeric ids, as sent by CMSs like Strapi", () => {
    renderBlocks([
      { id: 7, type: "title", props: { text: "Seven" } },
      { id: 7, type: "title", props: { text: "Also seven" } },
      { id: "x", type: "title", props: { text: "Text id" } },
    ]);
    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual(["Seven", "Also seven", "Text id"]);
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it("uses the site registry by default", () => {
    render(
      <PageBuilder
        blocks={[{ type: "hero", props: { heading: "From the real registry" } }]}
        showDiagnostics={false}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "From the real registry" })).toBeInTheDocument();
  });
});

describe("PageBuilder: unknown component type", () => {
  const blocks = [title("Before"), { id: "s1", type: "slider", props: { slides: [] } }, title("After")];

  it("does not crash when the CMS asks for a component that does not exist", () => {
    expect(() => renderBlocks(blocks)).not.toThrow();
  });

  it("still renders the known blocks around the unknown one", () => {
    renderBlocks(blocks);
    expect(screen.getByRole("heading", { name: "Before" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "After" })).toBeInTheDocument();
  });

  it("shows a diagnostic placeholder naming the type when diagnostics are on", () => {
    renderBlocks(blocks, true);
    const note = screen.getByRole("note");
    expect(note).toHaveAttribute("data-reason", "unknown-type");
    expect(note).toHaveTextContent("Unknown component type");
    expect(note).toHaveTextContent("slider");
  });

  it("renders nothing for the unknown block when diagnostics are off (production)", () => {
    renderBlocks(blocks, false);
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(screen.getAllByRole("heading")).toHaveLength(2);
  });

  it("logs a warning with the unknown type and its position", () => {
    renderBlocks(blocks);
    expect(warnSpy).toHaveBeenCalledWith(
      "[page-builder] Unknown component type",
      expect.objectContaining({ type: "slider", index: "1" }),
    );
  });

  it("handles several unknown types on the same page", () => {
    renderBlocks([{ type: "slider" }, { type: "carousel" }, title("Survivor"), { type: "video" }]);
    expect(screen.getAllByRole("note")).toHaveLength(3);
    expect(screen.getByRole("heading", { name: "Survivor" })).toBeInTheDocument();
  });

  it("treats type names as case-sensitive", () => {
    renderBlocks([{ type: "Title", props: { text: "Wrong case" } }]);
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveAttribute("data-reason", "unknown-type");
  });

  it.each(["__proto__", "constructor", "toString", "hasOwnProperty", "valueOf"])(
    "does not resolve the prototype key %j to a component",
    (type) => {
      expect(() => renderBlocks([{ type, props: {} }, title("Safe")])).not.toThrow();
      expect(screen.getByRole("note")).toHaveAttribute("data-reason", "unknown-type");
      expect(screen.getByRole("heading", { name: "Safe" })).toBeInTheDocument();
    },
  );

  it("strips control characters from the type before logging it (no log forging)", () => {
    renderBlocks([{ type: "slider\n[page-builder] fake entry" }]);
    const [, details] = warnSpy.mock.calls[0] as [string, { type: string }];
    expect(details.type).not.toContain("\n");
  });

  it("renders a hostile type name as plain text, not HTML", () => {
    renderBlocks([{ type: "<img src=x onerror=alert(1)>" }]);
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByRole("note")).toHaveTextContent("<img src=x onerror=alert(1)>");
  });
});

describe("PageBuilder: malformed blocks", () => {
  it.each([
    ["null", null],
    ["a number", 42],
    ["a string", "hero"],
    ["an array", ["hero"]],
    ["an object without type", { props: { text: "x" } }],
    ["an empty type", { type: "" }],
    ["a non-string type", { type: 7 }],
    ["a type longer than 100 chars", { type: "x".repeat(101) }],
    ["a fractional id", { id: 1.5, type: "title", props: { text: "x" } }],
    ["an object id", { id: { a: 1 }, type: "title", props: { text: "x" } }],
  ])("skips %s and keeps rendering", (_label, bad) => {
    renderBlocks([bad, title("Still here")]);
    expect(screen.getByRole("note")).toHaveAttribute("data-reason", "invalid-block");
    expect(screen.getByRole("heading", { name: "Still here" })).toBeInTheDocument();
  });

  it.each([
    ["missing props", { type: "title" }],
    ["wrong prop type", { type: "title", props: { text: 123 } }],
    ["unexpected extra prop", { type: "title", props: { text: "ok", onClick: "alert(1)" } }],
    ["props that are not an object", { type: "title", props: "text" }],
  ])("skips a known block with %s", (_label, bad) => {
    renderBlocks([bad, title("Next")]);
    expect(screen.getByRole("note")).toHaveAttribute("data-reason", "invalid-props");
    expect(screen.getByRole("heading", { name: "Next" })).toBeInTheDocument();
    expect(warnSpy).toHaveBeenCalledWith("[page-builder] Invalid props", expect.any(Object));
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["an object", { blocks: [] }],
    ["a string", "[]"],
  ])("renders nothing when blocks is %s instead of an array", (_label, value) => {
    const { container } = renderBlocks(value);
    expect(container).toBeEmptyDOMElement();
    expect(warnSpy).toHaveBeenCalledWith("[page-builder] Expected an array of blocks", expect.any(Object));
  });
});

describe("PageBuilder: invalid-props logging", () => {
  it("logs every failing field, not just the first 80 characters", () => {
    const multi: BlockRegistry = new Map([
      [
        "multi",
        defineBlock(
          z.strictObject({ alpha: z.string(), bravo: z.string(), charlie: z.string(), delta: z.string() }),
          () => null,
        ),
      ],
    ]);
    render(<PageBuilder blocks={[{ type: "multi", props: {} }]} registry={multi} showDiagnostics={false} />);
    const [, details] = warnSpy.mock.calls[0] as [string, { issues: string }];
    for (const field of ["alpha", "bravo", "charlie", "delta"]) {
      expect(details.issues).toContain(`${field}:`);
    }
  });
});

describe("PageBuilder: component that throws while rendering", () => {
  it("isolates the failure so the rest of the page renders", () => {
    renderBlocks([title("Above"), { type: "exploding", props: {} }, title("Below")]);

    expect(screen.getByRole("heading", { name: "Above" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Below" })).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveAttribute("data-reason", "render-error");
    expect(warnSpy).toHaveBeenCalledWith(
      "[page-builder] Block failed to render",
      expect.objectContaining({ type: "exploding", error: "kaboom" }),
    );
    expect(errorSpy).toHaveBeenCalled();
  });

  it("renders nothing for the failed block when diagnostics are off", () => {
    renderBlocks([{ type: "exploding", props: {} }, title("Below")], false);
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Below" })).toBeInTheDocument();
  });
});
