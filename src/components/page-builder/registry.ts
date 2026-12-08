import { CallToAction, callToActionSchema } from "@/components/blocks/CallToAction";
import { Features, featuresSchema } from "@/components/blocks/Features";
import { Hero, heroSchema } from "@/components/blocks/Hero";
import { Pricing, pricingSchema } from "@/components/blocks/Pricing";
import { Testimonials, testimonialsSchema } from "@/components/blocks/Testimonials";
import { defineBlock, type BlockRegistry } from "./types";

/**
 * Every block type the site can render. A Map (not a plain object) so a CMS
 * type such as "__proto__", "constructor" or "toString" can never resolve to
 * something inherited from Object.prototype.
 */
export const blockRegistry: BlockRegistry = new Map([
  ["hero", defineBlock(heroSchema, Hero)],
  ["features", defineBlock(featuresSchema, Features)],
  ["pricing", defineBlock(pricingSchema, Pricing)],
  ["testimonials", defineBlock(testimonialsSchema, Testimonials)],
  ["cta", defineBlock(callToActionSchema, CallToAction)],
]);
