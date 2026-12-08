import { z } from "zod";
import { anchorSchema, linkSchema, text } from "@/lib/schema-helpers";
import { SmartLink } from "./SmartLink";

export const callToActionSchema = z.strictObject({
  anchor: anchorSchema.optional(),
  heading: text(120),
  body: text(300).optional(),
  button: linkSchema,
});

export type CallToActionProps = z.infer<typeof callToActionSchema>;

export function CallToAction({ anchor, heading, body, button }: CallToActionProps) {
  return (
    <section id={anchor} className="scroll-mt-4 px-6 py-16 sm:py-24">
      <div className="mx-auto max-w-3xl rounded-3xl bg-ink px-6 py-12 text-center text-white sm:px-12">
        <h2 className="text-3xl font-bold tracking-tight">{heading}</h2>
        {body && <p className="mt-4 text-white/80">{body}</p>}
        <div className="mt-8">
          <SmartLink {...button} />
        </div>
      </div>
    </section>
  );
}
