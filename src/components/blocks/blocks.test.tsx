import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CallToAction } from "./CallToAction";
import { Features } from "./Features";
import { Hero, heroSchema } from "./Hero";
import { currencyDecimals, Pricing, pricingSchema } from "./Pricing";
import { Testimonials } from "./Testimonials";

afterEach(() => vi.restoreAllMocks());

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

  it("treats uppercase HTTPS links as external", () => {
    render(<Hero heading="H" primaryCta={{ label: "Upper", href: "HTTPS://example.com" }} />);
    const link = screen.getByRole("link", { name: "Upper" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("keeps mailto links in the same tab (no blank tab left behind)", () => {
    render(<Hero heading="H" primaryCta={{ label: "Mail", href: "mailto:hi@example.com" }} />);
    const link = screen.getByRole("link", { name: "Mail" });
    expect(link).toHaveAttribute("href", "mailto:hi@example.com");
    expect(link).not.toHaveAttribute("target");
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

  it("never rounds decimal prices", () => {
    const decimal = pricingSchema.parse({
      heading: "P",
      plans: [
        { name: "A", price: 9.99, cta: { label: "a", href: "/" } },
        { name: "B", price: 19.5, cta: { label: "b", href: "/" } },
        { name: "C", price: 0.4, cta: { label: "c", href: "/" } },
      ],
    });
    render(<Pricing {...decimal} />);
    expect(screen.getByText("$9.99")).toBeInTheDocument();
    expect(screen.getByText("$19.50")).toBeInTheDocument();
    expect(screen.getByText("$0.40")).toBeInTheDocument();
  });

  it.each([
    [1, "max-w-md"],
    [2, "md:grid-cols-2"],
    [3, "md:grid-cols-3"],
    [4, "lg:grid-cols-4"],
  ])("lays out %i plan(s) without a lonely card (%s)", (count, className) => {
    const plans = Array.from({ length: count }, (_, i) => ({ name: `P${i}`, price: i, cta: { label: `c${i}`, href: "/" } }));
    render(<Pricing {...pricingSchema.parse({ heading: "Grid", plans })} />);
    expect(screen.getAllByRole("list")[0]).toHaveClass(className);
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

describe("duplicate CMS text", () => {
  it("renders every item without React key warnings", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const plan = { name: "Pro", price: 1, features: ["Same", "Same"], cta: { label: "Buy", href: "/" } };
    render(
      <>
        <Features heading="F" items={[{ title: "Fast", description: "a" }, { title: "Fast", description: "a" }]} />
        <Pricing {...pricingSchema.parse({ heading: "P", plans: [plan, plan] })} />
        <Testimonials heading="T" items={[{ quote: "Same quote", author: "Ana" }, { quote: "Same quote", author: "Ana" }]} />
      </>,
    );
    expect(screen.getAllByRole("heading", { name: "Fast" })).toHaveLength(2);
    expect(screen.getAllByRole("heading", { name: "Pro" })).toHaveLength(2);
    expect(screen.getAllByText(/Same quote/)).toHaveLength(2);
    expect(errorSpy).not.toHaveBeenCalledWith(expect.stringContaining("same key"), expect.anything(), expect.anything());
    expect(errorSpy.mock.calls.flat().join(" ")).not.toMatch(/same key/i);
  });
});

describe("Pricing: prices are never rounded", () => {
  const withPrice = (price: number, currency = "USD") =>
    pricingSchema.safeParse({ heading: "P", currency, plans: [{ name: "A", price, cta: { label: "a", href: "/" } }] });

  it("knows each currency's decimal places", () => {
    expect(currencyDecimals("USD")).toBe(2);
    expect(currencyDecimals("JPY")).toBe(0);
    expect(currencyDecimals("KWD")).toBe(3);
    expect(currencyDecimals("dollars")).toBeNull();
  });

  it("reports a bad currency code as a validation error instead of throwing", () => {
    expect(() => withPrice(10, "dollars")).not.toThrow();
    expect(withPrice(10, "dollars").success).toBe(false);
  });

  it.each([
    [19.999, "USD"],
    [9.5, "JPY"],
    [1.2345, "KWD"],
  ])("rejects %s %s, which the page would have to round", (price, currency) => {
    const result = withPrice(price, currency);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["plans", 0, "price"]);
  });

  it.each([
    [19.99, "USD", "$19.99"],
    [0.1 + 0.2, "USD", "$0.30"],
    [1200, "JPY", "¥1,200"],
    [1.234, "KWD", "KWD 1.234"],
  ])("accepts %s %s and shows it exactly (%s)", (price, currency, shown) => {
    const result = withPrice(price, currency);
    expect(result.success).toBe(true);
    render(<Pricing {...result.data!} />);
    expect(screen.getByText(shown, { normalizer: (t) => t.replace(/\u00a0/g, " ").trim() })).toBeInTheDocument();
  });
});

describe("section anchors", () => {
  it("sets the id only when the editor gives an anchor", () => {
    const { container } = render(
      <>
        <Features anchor="features-a" heading="A" items={[{ title: "x", description: "y" }]} />
        <Features anchor="features-b" heading="B" items={[{ title: "x", description: "y" }]} />
        <Features heading="C" items={[{ title: "x", description: "y" }]} />
      </>,
    );
    const ids = Array.from(container.querySelectorAll("section")).map((s) => s.id);
    expect(ids).toEqual(["features-a", "features-b", ""]);
  });

  it.each(["Pricing", "#pricing", "1st", "has space", "a".repeat(51)])("rejects the anchor %j", (anchor) => {
    expect(heroSchema.safeParse({ heading: "H", anchor }).success).toBe(false);
  });
});
