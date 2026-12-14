import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getWork } from "@/lib/collection";
import { validPhone } from "@/lib/contact";
import { resolveLanguage } from "@/lib/i18n";
import { rentalQuote, validDuration, validStartDate } from "@/lib/rental";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const invalid = () => Response.json({ error: "Please check your details and try again." }, { status: 400 });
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
  if (!name || name.length > 100 || !validPhone(phone) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      message.length > 2000) return invalid();

  const work = getWork(data.slug);
  if (data.slug !== undefined && !work) return invalid();
  if (work && data.status !== work.status) {
    return Response.json({ error: "Availability changed" }, { status: 409 });
  }
  if (work?.status === "available") {
    if (data.choice !== "buy" && data.choice !== "rent") return invalid();
  } else if (data.choice !== undefined || (!work && !message)) return invalid();

  const renting = data.choice === "rent";
  if (renting) {
    if (!validDuration(data.months) || (data.startDate !== undefined && data.startDate !== "" &&
        !validStartDate(data.startDate))) return invalid();
  } else if (data.months !== undefined || data.startDate !== undefined) return invalid();
  const quote = work && renting ? rentalQuote(work.rent, data.months) : undefined;

  const id = randomUUID();
  const created = new Date().toISOString();
  const record = {
    id, created, name, email, phone: phone || null, message, language: resolveLanguage(data.language),
    ...(work && {
      work: work.title, slug: work.slug, artist: work.artist, status: work.status,
      choice: data.choice ?? (work.status === "sold" ? "similar" : "availability"),
      ...(data.choice === "buy" && { priceEUR: work.buy, period: "one-time" }),
      ...(quote && {
        priceEUR: quote.monthlyEUR, period: "monthly", ...quote,
        preferredStartDate: data.startDate || null,
      }),
    }),
  };
  const directory = process.env.ART33_INBOX || path.join(process.cwd(), ".data", "enquiries");
  try {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const file = created.replaceAll(":", "-") + "-" + id + ".json";
    await writeFile(path.join(directory, file), JSON.stringify(record, null, 2) + "\n", { mode: 0o600, flag: "wx" });
    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return Response.json({ error: "We couldn’t save your enquiry. Please try again later." }, { status: 503 });
  }
}
