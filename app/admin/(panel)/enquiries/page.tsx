import { artworkUrl, createSessionClient, orderedImages } from "@/lib/supabase";
import { enquiryType } from "@/lib/enquiries";
import { addressLines, deliveryFromRow } from "@/lib/checkout";
import { money } from "@/lib/i18n";
import { Inbox } from "./inbox";
import "./inbox.css";

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" });
const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" });

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const { open } = await searchParams;
  const session = await createSessionClient();
  const { data, error } = await session.from("enquiries")
    .select(`id, created_at, name, email, message, choice, work_title, artist_name, inbox_status,
      phone, locale, owner_note, work_status, months, total_cents, monthly_cents, discount_percent,
      price_cents, preferred_start, delivery_method, address_street, address_extra, address_postcode,
      address_city, address_country, works(work_images(sort, canvas_path, preview_path))`)
    .order("created_at", { ascending: false });
  if (error) return <p className="error" role="alert">Couldn’t load enquiries. Refresh to try again.</p>;

  return <Inbox key={open} initialOpen={open} entries={data.flatMap(row => {
    const type = enquiryType(row.choice);
    if (!type) return [];
    const work = Array.isArray(row.works) ? row.works[0] : row.works;
    const photo = orderedImages(work?.work_images)[0];
    const delivery = deliveryFromRow(row);
    const message = row.message;
    const received = new Date(row.created_at);
    const facts: [string, string][] = [];
    let summary = row.artist_name;
    if (type === "buy" && row.price_cents != null) {
      summary = money(row.price_cents / 100, "nl");
      facts.push(["Purchase price", summary]);
    } else if (type === "rent") {
      const duration = `${row.months} ${row.months === 1 ? "month" : "months"}`;
      const start = row.preferred_start && date.format(new Date(row.preferred_start));
      const total = money(row.total_cents / 100, "nl");
      summary = [duration, total + " total", start && "From " + start].filter(Boolean).join(" · ");
      facts.push(["Rental period", duration], ["Requested start", start || "Not specified"],
        ["Discount", row.discount_percent + "%"], ["Per month", money(row.monthly_cents / 100, "nl")],
        ["Rental total", total]);
    }
    if (delivery) {
      const shipping = delivery.method === "shipping";
      summary = [summary, shipping ? "Shipping · quote needed" : "Pickup"].filter(Boolean).join(" · ");
      facts.push(["Delivery", shipping ? "Shipping · quote needed" : "Free pickup"]);
      if (shipping) facts.push(["Shipping address", addressLines(delivery.address, "en")]);
    }
    return [{
      id: row.id, name: row.name, email: row.email, status: row.inbox_status,
      phone: row.phone, language: row.locale === "nl" ? "Dutch" : "English",
      note: row.owner_note ?? "", workStatus: row.work_status, facts,
      artwork: row.work_title, artist: row.artist_name, message,
      address: delivery?.method === "shipping" ? `${addressLines(delivery.address, "en")} ${delivery.address.country}` : null,
      photo: photo && artworkUrl(photo.preview_path), type, summary,
      received: row.created_at, date: date.format(received), time: time.format(received),
    }];
  })} />;
}
