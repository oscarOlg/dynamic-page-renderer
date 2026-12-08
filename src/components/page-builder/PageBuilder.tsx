import { Suspense } from "react";
import { z } from "zod";
import { warn } from "@/lib/log";
import { BlockDiagnostic } from "./BlockDiagnostic";
import { BlockErrorBoundary } from "./BlockErrorBoundary";
import { blockRegistry } from "./registry";
import type { BlockRegistry } from "./types";

const MAX_LOGGED_ISSUES = 10;

/** The shape every CMS block must have before we look at its type. */
const blockEnvelopeSchema = z.object({
  // CMSs use text ids (Contentful, Sanity) or numeric ids (Strapi); both are fine.
  id: z.union([z.string().min(1).max(100), z.number().int().nonnegative()]).optional(),
  type: z.string().min(1).max(100),
  props: z.unknown().optional(),
});

export interface PageBuilderProps {
  /** Raw blocks from the CMS. Typed as unknown on purpose: nothing is trusted until validated. */
  blocks: unknown;
  /** Defaults to the site's registry. Tests pass their own. */
  registry?: BlockRegistry;
  /** Show placeholders for skipped blocks. Defaults to on outside production. */
  showDiagnostics?: boolean;
}

/**
 * Renders a page from a headless-CMS block list.
 *
 * Each block is validated on its own, so one bad block never takes the page down:
 * - not an object / no "type"  -> skipped ("invalid-block")
 * - "type" not in the registry -> skipped ("unknown-type")
 * - props fail the block schema -> skipped ("invalid-props")
 * - component throws at render -> caught by BlockErrorBoundary ("render-error")
 * Skipped blocks are logged and render nothing in production.
 */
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
          // Room for every issue (up to the first 10) so editors can see what to fix.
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
            {/* Suspense lets server rendering finish (HTTP 200) when a block throws;
                React then retries that block on the client, where the boundary catches it. */}
            <Suspense fallback={null}>
              <Block {...(parsed.data as Record<string, unknown>)} />
            </Suspense>
          </BlockErrorBoundary>
        );
      })}
    </>
  );
}
