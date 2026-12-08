import { z } from "zod";
import { anchorSchema, text } from "@/lib/schema-helpers";

export const testimonialsSchema = z.strictObject({
  anchor: anchorSchema.optional(),
  heading: text(120),
  items: z
    .array(z.strictObject({ quote: text(500), author: text(80), role: text(80).optional() }))
    .min(1)
    .max(9),
});

export type TestimonialsProps = z.infer<typeof testimonialsSchema>;

export function Testimonials({ anchor, heading, items }: TestimonialsProps) {
  return (
    <section id={anchor} className="scroll-mt-4 px-6 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <h2 className="text-center text-3xl font-bold tracking-tight text-ink">{heading}</h2>
        <ul className="mt-12 grid gap-6 md:grid-cols-2">
          {/* Keys use the position: CMS text is not guaranteed to be unique. */}
          {items.map((item, i) => (
            <li key={i}>
              <figure className="h-full rounded-2xl border border-ink/10 bg-surface p-6">
                <blockquote className="text-ink">“{item.quote}”</blockquote>
                <figcaption className="mt-4 text-sm text-muted">
                  <span className="font-semibold text-ink">{item.author}</span>
                  {item.role && <>, {item.role}</>}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
