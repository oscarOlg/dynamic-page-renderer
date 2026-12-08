import Link from "next/link";
import type { LinkProps } from "@/lib/schema-helpers";
import { isExternalHref } from "@/lib/safe-url";

type Variant = "primary" | "secondary";

const styles: Record<Variant, string> = {
  primary:
    "bg-brand text-white hover:bg-brand-dark focus-visible:outline-brand",
  secondary:
    "border border-ink/20 text-ink hover:border-ink/40 focus-visible:outline-ink",
};

/** A CTA link. The href was already validated by the block's schema. */
export function SmartLink({ label, href, variant = "primary" }: LinkProps & { variant?: Variant }) {
  const className = `inline-flex min-h-11 items-center justify-center rounded-full px-6 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${styles[variant]}`;

  if (isExternalHref(href)) {
    return (
      <a href={href} className={className} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {label}
    </Link>
  );
}
