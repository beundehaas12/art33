import { revalidatePath } from "next/cache";
import { artworkUrl, createPublicClient, createServiceClient, orderedImages, relatedName } from "@/lib/supabase";
import { readDescription } from "@/lib/photography";
import { sampleFor } from "@/lib/sample-photos";
import { validPhone } from "@/lib/contact";
import { deliveryColumns, parseDelivery } from "@/lib/checkout";
import { resolveLanguage } from "@/lib/i18n";
import { rentalQuote, validDuration, validStartDate, type RentalPricing, type RoundApply, type RoundMode } from "@/lib/rental";
import { roundApplies, roundModes } from "@/lib/rental";
import { getCopy } from "@/lib/content";
import { deliverContact, deliverEnquiry, type EnquiryMail } from "@/lib/enquiry-mail";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const invalid = () => Response.json({ error: "Please check your details and try again." }, { status: 400 });
  const unavailable = () => Response.json({ error: "We couldn’t save your enquiry. Please try again later." }, { status: 503 });
  if (!request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 16384) return invalid();

  const data = await request.json().catch(() => null);
  if (!data || typeof data.name !== "string" || typeof data.email !== "string" ||
      typeof data.message !== "string") return invalid();

  const name = data.name.trim();
  const email = data.email.trim();
  if (data.phone !== undefined && typeof data.phone !== "string") return invalid();
  const phone = data.phone?.trim() || "";
  const message = data.message.trim();
  const language = resolveLanguage(data.language);
  if (!name || name.length > 100 || !validPhone(phone) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      message.length > 2000) return invalid();

  const service = createServiceClient();
  let artwork: EnquiryMail["artwork"];
  let work: {
    id: string; title: string; status: string; published: boolean;
    buy_cents: number; rent_monthly_cents: number; artist: string;
  } | null = null;
  if (data.slug !== undefined) {
    if (typeof data.slug !== "string") return invalid();
    const found = await service.from("works")
      .select(`id, title, status, published, buy_cents, rent_monthly_cents, artists(name),
        slug, year, width_cm, height_cm, work_copy(locale, medium, description),
        work_images(sort, canvas_path, preview_path)`)
      .eq("slug", data.slug).maybeSingle();
    if (found.error) return unavailable();
    if (!found.data?.published) return invalid();
    work = { ...found.data, artist: relatedName(found.data.artists) };
    const row = found.data;
    const info = row.work_copy.find(item => item.locale === language);
    const photos = orderedImages(row.work_images);
    if (info && photos.length) {
      const { frame, framePhoto } = readDescription(info.description);
      const demo = sampleFor(row.slug, row.title, work.artist, photos.map(p => p.canvas_path), frame, framePhoto);
      artwork = {
        slug: row.slug, year: row.year, medium: info.medium,
        dimensions: `${row.width_cm} × ${row.height_cm} cm`,
        frame: [frame.material, frame.finish].filter(Boolean).join(" · "),
        photo: demo && row.slug !== "static" ? `/images/frame-${row.slug}-preview.webp` : artworkUrl(photos[0].preview_path),
      };
    }
  }
  if (work && data.status !== work.status) {
    return Response.json({ error: "Availability changed" }, { status: 409 });
  }
  if (work?.status === "available") {
    if (data.choice !== "buy" && data.choice !== "rent") return invalid();
  } else if (data.choice !== undefined || (!work && !message)) return invalid();

  const renting = data.choice === "rent";
  const delivery = parseDelivery(data.delivery);
  if (work?.status === "available") {
    if (!delivery) return invalid();
  } else if (data.delivery !== undefined || data.subtotalCents !== undefined) return invalid();
  if (renting) {
    if (!validDuration(data.months) || (data.startDate !== undefined && data.startDate !== "" &&
        !validStartDate(data.startDate))) return invalid();
  } else if (data.months !== undefined || data.startDate !== undefined) return invalid();

  let quote: ReturnType<typeof rentalQuote> | undefined;
  if (work && renting) {
    const supabase = createPublicClient();
    const [tiers, pricing] = await Promise.all([
      supabase.from("rental_tiers").select("min_months, discount_percent").order("min_months"),
      supabase.from("rental_pricing").select("round_to_cents, round_mode, round_apply").eq("id", 1).single(),
    ]);
    const row = pricing.data;
    if (tiers.error || pricing.error || !tiers.data?.length || !row ||
        (row.round_to_cents !== 1 && row.round_to_cents !== 100) ||
        !roundModes.includes(row.round_mode as RoundMode) ||
        !roundApplies.includes(row.round_apply as RoundApply)) return unavailable();
    const rule: RentalPricing = {
      roundToCents: row.round_to_cents,
      roundMode: row.round_mode as RoundMode,
      roundApply: row.round_apply as RoundApply,
    };
    quote = rentalQuote(work.rent_monthly_cents / 100, data.months, tiers.data.map((tier) => ({
      months: tier.min_months, discount: tier.discount_percent,
    })), rule);
  }

  if (!work) {
    const sent = await deliverContact({ name, email, phone: phone || null, message }, new URL(request.url).origin);
    if (!sent) return unavailable();
    return Response.json({ ok: true }, { status: 201 });
  }

  // The client echoes the reviewed subtotal. Only the server's quote is stored.
  if (delivery && work && data.subtotalCents !== (quote?.totalCents ?? work.buy_cents)) {
    return Response.json({ error: "Price changed" }, { status: 409 });
  }
  const choice = work ? data.choice ?? (work.status === "sold" ? "similar" : "availability") : null;
  const inserted = await service.from("enquiries").insert({
    name, email, phone: phone || null, locale: language,
    message, ...deliveryColumns(delivery),
    work_id: work?.id ?? null,
    work_title: work?.title ?? null,
    artist_name: work?.artist ?? null,
    work_status: work?.status ?? null,
    choice,
    price_cents: choice === "buy" ? work?.buy_cents ?? null : null,
    ...(quote && {
      months: quote.months,
      discount_percent: quote.discountPercent,
      base_monthly_cents: quote.baseMonthlyCents,
      monthly_cents: quote.monthlyCents,
      total_cents: quote.totalCents,
      savings_cents: quote.savingsCents,
      preferred_start: data.startDate || null,
      round_to_cents: quote.roundToCents,
      round_mode: quote.roundMode,
      round_apply: quote.roundApply,
    }),
  }).select("id").single();
  if (inserted.error) {
    if (inserted.error.message.includes("Invalid enquiry")) return invalid();
    return unavailable();
  }
  if ((choice === "buy" || choice === "rent") && work && delivery && inserted.data?.id) {
    const texts = await getCopy();
    await deliverEnquiry({
      id: inserted.data.id,
      language, artwork, delivery, deliveryMethod: delivery.method,
      name, email, phone: phone || null, message, choice,
      workTitle: work.title, artist: work.artist,
      priceCents: choice === "buy" ? work.buy_cents : null,
      ...(quote && {
        months: quote.months,
        discountPercent: quote.discountPercent,
        monthlyCents: quote.monthlyCents,
        totalCents: quote.totalCents,
        savingsCents: quote.savingsCents,
        preferredStart: data.startDate || null,
      }),
    }, new URL(request.url).origin, texts[language], texts.en);
  }
  revalidatePath("/admin", "layout");
  return Response.json({ ok: true }, { status: 201 });
}
