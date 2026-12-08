import { z } from "zod";
import { anchorSchema, linkSchema, text } from "@/lib/schema-helpers";
import { SmartLink } from "./SmartLink";

export const heroSchema = z.strictObject({
  anchor: anchorSchema.optional(),
  eyebrow: text(60).optional(),
  heading: text(120),
  subheading: text(300).optional(),
  primaryCta: linkSchema.optional(),
  secondaryCta: linkSchema.optional(),
});

export type HeroProps = z.infer<typeof heroSchema>;

export function Hero({ anchor, eyebrow, heading, subheading, primaryCta, secondaryCta }: HeroProps) {
  return (
    <section id={anchor} className="scroll-mt-4 bg-gradient-to-b from-brand-light to-surface px-6 py-20 text-center sm:py-28">
      <div className="mx-auto max-w-3xl">
        {eyebrow && <p className="text-sm font-semibold uppercase tracking-widest text-brand">{eyebrow}</p>}
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-balance text-ink sm:text-6xl">{heading}</h1>
        {subheading && <p className="mt-6 text-lg text-pretty text-muted">{subheading}</p>}
        {(primaryCta || secondaryCta) && (
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {primaryCta && <SmartLink {...primaryCta} />}
            {secondaryCta && <SmartLink {...secondaryCta} variant="secondary" />}
          </div>
        )}
      </div>
    </section>
  );
}
