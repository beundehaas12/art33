import { notFound } from "next/navigation";
import { createSessionClient } from "@/lib/supabase";
import { EnquiryEditor } from "./editor";

const when = new Intl.DateTimeFormat("nl-NL", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Amsterdam" });
const money = new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" });

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await createSessionClient();
  const { data } = await session.from("enquiries").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const summary = data.work_title
    ? [data.work_title, data.artist_name, data.work_status, data.choice].filter(Boolean).join(" · ")
    : null;
  const price = data.choice === "buy" && data.price_cents != null
    ? money.format(data.price_cents / 100)
    : data.choice === "rent" && data.total_cents != null
      ? `${data.months} ${data.months === 1 ? "month" : "months"} · ${money.format((data.monthly_cents ?? 0) / 100)} / month · ${money.format(data.total_cents / 100)} total (${data.discount_percent}% discount)${data.preferred_start ? " · Requested start " + data.preferred_start : ""}`
      : null;
  return <EnquiryEditor enquiry={{
    id: data.id,
    createdLabel: when.format(new Date(data.created_at)),
    name: data.name,
    email: data.email,
    phone: data.phone,
    message: data.message,
    locale: data.locale,
    summary,
    price,
    inboxStatus: data.inbox_status,
    ownerNote: data.owner_note ?? "",
  }} />;
}
