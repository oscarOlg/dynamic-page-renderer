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
