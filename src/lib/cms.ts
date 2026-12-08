import { z } from "zod";
import data from "@/content/data.json";

const pageSchema = z.object({
  page: z.object({
    slug: z.string().min(1),
    title: z.string().min(1).max(120),
    description: z.string().max(300),
    updatedAt: z.iso.datetime().optional(),
  }),
  // Blocks stay unknown here; the PageBuilder validates each one on its own
  // so a single bad block cannot fail the whole page.
  blocks: z.array(z.unknown()),
});

export type Page = z.infer<typeof pageSchema>;

/**
 * Mimics fetching a page from a headless CMS. The "response" is the hardcoded
 * data.json, validated like any untrusted API response.
 */
export async function getPage(raw: unknown = data): Promise<Page> {
  return pageSchema.parse(raw);
}
