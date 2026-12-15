import { cache } from "react";
import { readDescription, type Photo } from "./photography";
import { sampleFor, samplePhotos } from "./sample-photos";
import type { Painting, Status } from "./collection";
import type { RentalPricing, RentalTier, RoundApply, RoundMode } from "./rental";
import { roundApplies, roundModes } from "./rental";
import type { DocumentSlug, SiteData } from "./site";
import { footerPages } from "./site";
import { artworkUrl, createPublicClient } from "./supabase";

type CatalogueRow = {
  slug: string;
  title: string;
  artist: string;
  year: number;
  width_cm: number;
  height_cm: number;
  buy_cents: number;
  rent_monthly_cents: number;
  status: Status;
  origin_en: string;
  medium_en: string;
  alt_en: string;
  description_en: string;
  origin_nl: string;
  medium_nl: string;
  alt_nl: string;
  description_nl: string;
  canvas_path: string;
  preview_path: string;
  width_px: number;
  height_px: number;
  photos?: unknown;
};

function photoList(value: unknown) {
  let parsed = value;
  if (typeof value === "string") {
    try { parsed = JSON.parse(value); } catch { return []; }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((item) => {
    if (!item || typeof item !== "object" || !("canvas" in item) || !("preview" in item)) return [];
    const canvas = item.canvas;
    const preview = item.preview;
    if (typeof canvas !== "string" || typeof preview !== "string") return [];
    return [{ canvas, preview }];
  });
}

function painting(row: CatalogueRow): Painting {
  const en = readDescription(row.description_en);
  const nl = readDescription(row.description_nl);
  const paths = photoList(row.photos);
  if (!paths.length) paths.push({ canvas: row.canvas_path, preview: row.preview_path });
  const demo = sampleFor(row.slug, row.title, row.artist, paths.map(photo => photo.canvas), en.frame, en.framePhoto);
  const photos: Photo[] = paths.map(({ canvas, preview }, index) => ({
    image: artworkUrl(canvas), preview: artworkUrl(preview),
    // Reserve the cover's natural space before its image finishes loading.
    ...(canvas === row.canvas_path && { width: row.width_px, height: row.height_px }),
    kind: canvas === en.framePhoto ? "detail" : index === 0 ? "cover" : "photo",
  }));
  return {
    status: row.status,
    slug: row.slug,
    title: row.title,
    artist: row.artist,
    origin: row.origin_en,
    year: row.year,
    medium: row.medium_en,
    width: row.width_cm,
    height: row.height_cm,
    buy: row.buy_cents / 100,
    rent: row.rent_monthly_cents / 100,
    alt: row.alt_en,
    description: en.description,
    frame: en.frame,
    photos: demo ? samplePhotos(row.slug, photos[0]) : photos,
    sample: !!demo,
    nl: { origin: row.origin_nl, medium: row.medium_nl, alt: row.alt_nl, description: nl.description, frame: nl.frame },
  };
}

function tiersOf(rows: { min_months: number; discount_percent: number }[]): RentalTier[] {
  return rows.map((row) => ({ months: row.min_months, discount: row.discount_percent }));
}

function pricingOf(row: { round_to_cents: number; round_mode: string; round_apply: string }): RentalPricing {
  if ((row.round_to_cents !== 1 && row.round_to_cents !== 100) ||
      !roundModes.includes(row.round_mode as RoundMode) ||
      !roundApplies.includes(row.round_apply as RoundApply)) {
    throw new Error("The rental pricing row is invalid");
  }
  return {
    roundToCents: row.round_to_cents,
    roundMode: row.round_mode as RoundMode,
    roundApply: row.round_apply as RoundApply,
  };
}

export const getSiteData = cache(async (): Promise<SiteData> => {
  const supabase = createPublicClient();
  const [catalogue, tiers, pricing, documents] = await Promise.all([
    supabase.from("catalogue").select("*").order("sort_at", { ascending: false }),
    supabase.from("rental_tiers").select("min_months, discount_percent").order("min_months"),
    supabase.from("rental_pricing").select("round_to_cents, round_mode, round_apply").eq("id", 1).single(),
    supabase.from("documents").select("slug,locale,title,published").eq("published", true),
  ]);
  if (catalogue.error || tiers.error || pricing.error || documents.error || !pricing.data || !tiers.data?.length) {
    throw new Error("The gallery data is unavailable");
  }
  return {
    works: ((catalogue.data ?? []) as CatalogueRow[]).map(painting),
    tiers: tiersOf(tiers.data),
    pricing: pricingOf(pricing.data),
    legal: footerPages(documents.data ?? []),
  };
});

export async function getWork(slug: string) {
  const { works } = await getSiteData();
  return works.find((work) => work.slug === slug);
}

export async function getDocument(slug: DocumentSlug, locale: "nl" | "en") {
  const supabase = createPublicClient();
  const { data, error } = await supabase.from("documents").select("title, body").eq("slug", slug).eq("locale", locale).maybeSingle();
  if (error) throw new Error("The page is unavailable");
  return data;
}
