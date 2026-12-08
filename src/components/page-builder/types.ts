import type { ComponentType } from "react";
import type { z } from "zod";

/** A block the PageBuilder knows how to render: a props schema plus a component. */
export interface BlockDefinition {
  schema: z.ZodType;
  component: ComponentType<Record<string, unknown>>;
}

/** Maps a CMS "type" string to its block definition. */
export type BlockRegistry = ReadonlyMap<string, BlockDefinition>;

/** Ties a schema to its component so the component's props always match what the schema outputs. */
export function defineBlock<S extends z.ZodType>(
  schema: S,
  component: ComponentType<z.output<S>>,
): BlockDefinition {
  return { schema, component: component as unknown as ComponentType<Record<string, unknown>> };
}
