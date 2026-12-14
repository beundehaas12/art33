import type { Painting } from "./collection";
import type { RentalPricing, RentalTier } from "./rental";

export const documentSlugs = ["privacy", "cookies", "terms"] as const;
export type DocumentSlug = typeof documentSlugs[number];

export type SiteData = {
  works: Painting[];
  tiers: RentalTier[];
  pricing: RentalPricing;
  legal: DocumentSlug[];
};

export function isDocumentSlug(value: string): value is DocumentSlug {
  return (documentSlugs as readonly string[]).includes(value);
}
