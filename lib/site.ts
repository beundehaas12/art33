import type { Painting } from "./collection";
import type { RentalPricing, RentalTier } from "./rental";

export const documentSlugs = ["privacy", "cookies", "terms"] as const;
export type DocumentSlug = typeof documentSlugs[number];

export type SiteData = {
  works: Painting[];
  tiers: RentalTier[];
  pricing: RentalPricing;
  legal: { slug: DocumentSlug; en: string; nl: string }[];
};

export function footerPages(rows: { slug: string; locale: string; title: string; published: boolean }[]): SiteData["legal"] {
  const titles = new Map(rows.filter(row => row.published).map(row => [row.slug + ":" + row.locale, row.title.trim()]));
  return documentSlugs.flatMap(slug => {
    const nl = titles.get(slug + ":nl");
    const en = titles.get(slug + ":en");
    return nl && en ? [{ slug, nl, en }] : [];
  });
}

export function isDocumentSlug(value: string): value is DocumentSlug {
  return (documentSlugs as readonly string[]).includes(value);
}
