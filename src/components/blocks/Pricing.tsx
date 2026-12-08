import { z } from "zod";
import { anchorSchema, linkSchema, text } from "@/lib/schema-helpers";
import { SmartLink } from "./SmartLink";

const planSchema = z.strictObject({
  name: text(60),
  price: z.number().nonnegative().max(1_000_000),
  period: text(20).optional(),
  description: text(200).optional(),
  features: z.array(text(120)).max(12).default([]),
  cta: linkSchema,
  highlighted: z.boolean().default(false),
});

/**
 * Decimal places the currency uses: 2 for USD, 0 for JPY, 3 for KWD.
 * Null for a code Intl rejects. Never throws, because it runs inside schema
 * validation, where a throw would crash the page instead of skipping the block.
 */
export function currencyDecimals(currency: string): number | null {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return null;
  }
}

/** True when the price has no more decimal places than the currency allows (so it is never rounded). */
function fitsCurrency(price: number, decimals: number): boolean {
  const scaled = price * 10 ** decimals;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
}

export const pricingSchema = z
  .strictObject({
    anchor: anchorSchema.optional(),
    heading: text(120),
    intro: text(300).optional(),
    currency: z.string().regex(/^[A-Z]{3}$/, "ISO 4217 code, e.g. USD").default("USD"),
    plans: z.array(planSchema).min(1).max(4),
  })
  .superRefine(({ currency, plans }, ctx) => {
    const decimals = currencyDecimals(currency);
    if (decimals === null) {
      ctx.addIssue({ code: "custom", path: ["currency"], message: "Unknown currency code" });
      return;
    }
    plans.forEach((plan, i) => {
      if (!fitsCurrency(plan.price, decimals)) {
        ctx.addIssue({
          code: "custom",
          path: ["plans", i, "price"],
          message: `${currency} prices allow at most ${decimals} decimal place(s); the page would show a rounded price`,
        });
      }
    });
  });

export type PricingProps = z.infer<typeof pricingSchema>;

/** One column per plan on wide screens, so 4 plans never leave one card alone on a row. */
const gridColumns: Record<number, string> = {
  1: "mx-auto max-w-md",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-2 lg:grid-cols-4",
};

export function Pricing({ anchor, heading, intro, currency, plans }: PricingProps) {
  // "$29" for whole amounts, "$9.99" / "$19.50" otherwise. The schema guarantees the
  // price has no more decimals than the currency uses, so formatting never rounds it.
  const format = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    trailingZeroDisplay: "stripIfInteger",
  });

  return (
    <section id={anchor} className="scroll-mt-4 bg-brand-light/40 px-6 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <h2 className="text-center text-3xl font-bold tracking-tight text-ink">{heading}</h2>
        {intro && <p className="mx-auto mt-4 max-w-2xl text-center text-muted">{intro}</p>}
        <ul className={`mt-12 grid gap-6 ${gridColumns[plans.length] ?? gridColumns[3]}`}>
          {/* Keys use the position: CMS text is not guaranteed to be unique. */}
          {plans.map((plan, i) => (
            <li
              key={i}
              className={`flex flex-col rounded-2xl bg-surface p-8 ${
                plan.highlighted ? "border-2 border-brand shadow-lg" : "border border-ink/10"
              }`}
            >
              <h3 className="text-lg font-semibold text-ink">{plan.name}</h3>
              {plan.description && <p className="mt-2 text-sm text-muted">{plan.description}</p>}
              <p className="mt-6 text-ink">
                <span className="text-4xl font-bold">{plan.price === 0 ? "Free" : format.format(plan.price)}</span>
                {plan.price > 0 && plan.period && <span className="text-sm text-muted"> / {plan.period}</span>}
              </p>
              <ul className="mt-6 flex-1 space-y-2 text-sm text-muted">
                {plan.features.map((feature, j) => (
                  <li key={j} className="flex gap-2">
                    <span aria-hidden="true" className="text-brand">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <SmartLink {...plan.cta} variant={plan.highlighted ? "primary" : "secondary"} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
