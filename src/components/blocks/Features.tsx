import { z } from "zod";
import { anchorSchema, text } from "@/lib/schema-helpers";

export const featuresSchema = z.strictObject({
  anchor: anchorSchema.optional(),
  heading: text(120),
  intro: text(300).optional(),
  items: z
    .array(z.strictObject({ title: text(80), description: text(300) }))
    .min(1)
    .max(12),
});

export type FeaturesProps = z.infer<typeof featuresSchema>;

export function Features({ anchor, heading, intro, items }: FeaturesProps) {
  return (
    <section id={anchor} className="scroll-mt-4 px-6 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <h2 className="text-center text-3xl font-bold tracking-tight text-ink">{heading}</h2>
        {intro && <p className="mx-auto mt-4 max-w-2xl text-center text-muted">{intro}</p>}
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {/* Keys use the position: CMS text is not guaranteed to be unique. */}
          {items.map((item, i) => (
            <li key={i} className="rounded-2xl border border-ink/10 bg-surface p-6">
              <h3 className="font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm text-muted">{item.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
