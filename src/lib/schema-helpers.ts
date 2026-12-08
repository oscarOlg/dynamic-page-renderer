import { z } from "zod";
import { isSafeHref } from "./safe-url";

/** Plain text from the CMS. Bounded so a bad payload cannot bloat the page. */
export const text = (max = 200) => z.string().trim().min(1).max(max);

export const safeHref = z.string().refine(isSafeHref, { message: "Unsafe or unsupported URL" });

export const linkSchema = z.strictObject({
  label: text(60),
  href: safeHref,
});

export type LinkProps = z.infer<typeof linkSchema>;

/**
 * Optional in-page anchor for a section ("pricing" makes "#pricing" links work).
 * Set by the editor per block, so two blocks of the same type don't share an id.
 */
export const anchorSchema = z
  .string()
  .regex(/^[a-z][a-z0-9-]{0,49}$/, "lowercase letters, digits and dashes, starting with a letter");
