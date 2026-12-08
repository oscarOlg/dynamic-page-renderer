import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CallToAction } from "./CallToAction";
import { Features } from "./Features";
import { Hero, heroSchema } from "./Hero";
import { Pricing, pricingSchema } from "./Pricing";
import { Testimonials } from "./Testimonials";

describe("Hero", () => {
  it("renders heading and both CTAs", () => {
    render(
      <Hero
        eyebrow="Eyebrow"
        heading="Main heading"
        subheading="Sub"
        primaryCta={{ label: "Go", href: "/go" }}
        secondaryCta={{ label: "Docs", href: "https://example.com/docs" }}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Main heading" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go" })).toHaveAttribute("href", "/go");
  });

  it("opens external links in a new tab without leaking the opener or referrer", () => {
    render(<Hero heading="H" primaryCta={{ label: "Docs", href: "https://example.com" }} />);
    const link = screen.getByRole("link", { name: "Docs" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("schema rejects javascript: links", () => {
    const result = heroSchema.safeParse({ heading: "H", primaryCta: { label: "x", href: "javascript:alert(1)" } });
    expect(result.success).toBe(false);
  });
});

describe("Pricing", () => {
  const props = pricingSchema.parse({
    heading: "Pricing",
    plans: [
      { name: "Free", price: 0, cta: { label: "Start", href: "/" } },
      { name: "Pro", price: 29, period: "month", features: ["A"], cta: { label: "Buy", href: "/" }, highlighted: true },
    ],
  });

  it("formats prices and shows Free for zero", () => {
    render(<Pricing {...props} />);
    expect(screen.getByText("Free", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("$29")).toBeInTheDocument();
    expect(screen.getByText("/ month")).toBeInTheDocument();
  });

  it("schema rejects negative prices and bad currency codes", () => {
    expect(pricingSchema.safeParse({ ...props, plans: [{ ...props.plans[0], price: -1 }] }).success).toBe(false);
    expect(pricingSchema.safeParse({ ...props, currency: "dollars" }).success).toBe(false);
  });
});

describe("Features, Testimonials, CallToAction", () => {
  it("render their content", () => {
    render(
      <>
        <Features heading="Features" items={[{ title: "Fast", description: "Very" }]} />
        <Testimonials heading="Quotes" items={[{ quote: "Great", author: "Ana", role: "Editor" }]} />
        <CallToAction heading="Act now" body="Body" button={{ label: "Contact", href: "mailto:a@example.com" }} />
      </>,
    );
    expect(screen.getByRole("heading", { name: "Fast" })).toBeInTheDocument();
    expect(screen.getByText(/Great/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "mailto:a@example.com");
  });
});
