import type { Language } from "./i18n";
import type { Delivery } from "./checkout";

export type EnquiryMail = {
  language: Language;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  choice: "buy" | "rent";
  deliveryMethod?: Delivery["method"];
  workTitle: string;
  artist: string;
  artwork?: {
    slug: string;
    photo: string;
    medium: string;
    dimensions: string;
    year: number;
    frame: string;
  };
  priceCents: number | null;
  months?: number;
  discountPercent?: number;
  monthlyCents?: number;
  totalCents?: number;
  savingsCents?: number;
  preferredStart?: string | null;
};

const copy = {
  en: {
    month: "month",
    months: "months",
    monthly: "Monthly price",
    discount: "Discount",
    save: "You save",
    start: "Preferred start date",
    visitorSubject: (title: string) => `We received your request for ${title}`,
  },
  nl: {
    month: "maand",
    months: "maanden",
    monthly: "Maandprijs",
    discount: "Korting",
    save: "Je bespaart",
    start: "Gewenste startdatum",
    visitorSubject: (title: string) => `We hebben je aanvraag voor ${title} ontvangen`,
  },
};

function euros(cents: number, language: Language) {
  const value = cents / 100;
  return new Intl.NumberFormat(language === "nl" ? "nl-NL" : "en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);
}

function writtenDate(value: string, language: Language) {
  return new Intl.DateTimeFormat(language === "nl" ? "nl-NL" : "en-GB", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

// One published Resend template serves both languages and both kinds of enquiry.
// Only send display strings. Free-form visitor messages stay out of the HTML.
export function enquiryVariables(enquiry: EnquiryMail, site: string) {
  const art = enquiry.artwork;
  if (!art || !art.photo) return null;
  const nl = enquiry.language === "nl";
  const renting = enquiry.choice === "rent";
  const labels = copy[enquiry.language];
  const price = (cents: number) => euros(cents, enquiry.language);
  const original = nl ? "Handgeschilderd origineel" : "Hand-painted original";
  const frame = art.frame || (nl ? "Op maat gemaakt" : "Custom made");
  const name = enquiry.name.split(/\s+/)[0];
  const greeting = /^[\p{L}\p{M}’'-]{1,40}$/u.test(name) ? " " + name : "";
  const promise = nl ? "We nemen binnen 48 uur contact met je op." : "We’ll be in touch within 48 hours.";
  const shipping = enquiry.deliveryMethod === "shipping";
  const deliveryNote = shipping
    ? nl ? "We sturen je eerst een aparte offerte voor het vervoer." : "We’ll send you a separate shipping quote first."
    : nl ? "Je kunt het werk op afspraak gratis afhalen." : "Pickup is free by appointment.";
  const intro = nl
    ? `Hoi${greeting}, we hebben je ${renting ? "huuraanvraag" : "koopaanvraag"} voor ${enquiry.workTitle} ontvangen.`
    : `Hi${greeting}, we’ve received your request to ${renting ? "rent" : "buy"} ${enquiry.workTitle}.`;
  const common = {
    LANGUAGE: enquiry.language,
    SUBJECT_LINE: labels.visitorSubject(enquiry.workTitle),
    PREVIEW_TEXT: promise,
    GALLERY_URL: site,
    LOGO_URL: site + "/email/art33.png",
    HEADING_URL: site + "/email/thanks-" + enquiry.language + ".png",
    HEADING: nl ? "Bedankt!" : "Thank you!",
    INTRO: intro,
    PROMISE: enquiry.deliveryMethod
      ? [promise, deliveryNote, nl ? "De betaling regelen we daarna." : "We’ll arrange payment afterwards."].join(" ")
      : promise,
    ARTWORK_URL: art.photo.startsWith("/") ? site + art.photo : art.photo,
    WORK_URL: site + "/work/" + encodeURIComponent(art.slug),
    WORK_TITLE: enquiry.workTitle,
    ARTIST: enquiry.artist,
    VIEW_WORK: nl ? "Bekijk het werk" : "View artwork",
    FRAME_NOTE: nl
      ? "De lijst op maat is inbegrepen. Samen met onze lokale lijstenmaker kozen we de kleur, het materiaal en de breedte van de lijst voor dit handgeschilderde origineel."
      : "The custom frame is included. We chose the colour, material and width with our local framer to complement this hand-painted original.",
    QUESTION: nl ? "Nog een vraag?" : "Any questions?",
    REPLY_NOTE: nl ? "Antwoord gerust op deze e-mail. We helpen je graag." : "Just reply to this email. We’re happy to help.",
  };
  if (!renting) {
    if (enquiry.priceCents == null) return null;
    return {
      ...common,
      REQUEST_TYPE: nl ? "Koopaanvraag" : "Purchase enquiry",
      ART_INFO: original,
      LABEL_1: nl ? "Jaar" : "Year", VALUE_1: String(art.year),
      LABEL_2: nl ? "Techniek" : "Medium", VALUE_2: art.medium,
      LABEL_3: nl ? "Afmetingen" : "Dimensions", VALUE_3: art.dimensions,
      LABEL_4: nl ? "Lijst" : "Frame", VALUE_4: frame,
      TOTAL_LABEL: shipping ? (nl ? "Koopprijs excl. vervoer" : "Price excl. shipping") : (nl ? "Koopprijs" : "Purchase price"),
      TOTAL_PRICE: price(enquiry.priceCents),
    };
  }
  const { months, monthlyCents, totalCents, discountPercent, savingsCents, preferredStart } = enquiry;
  if (!months || monthlyCents == null || totalCents == null || discountPercent == null || savingsCents == null) return null;
  return {
    ...common,
    REQUEST_TYPE: nl ? "Huuraanvraag" : "Rental enquiry",
    ART_INFO: [art.year, art.medium, art.dimensions, art.frame].filter(Boolean).join(" · "),
    LABEL_1: nl ? "Huurperiode" : "Rental period",
    VALUE_1: `${months} ${months === 1 ? labels.month : labels.months}`,
    LABEL_2: labels.start,
    VALUE_2: preferredStart ? writtenDate(preferredStart, enquiry.language) : (nl ? "In overleg" : "To be agreed"),
    LABEL_3: labels.discount,
    VALUE_3: savingsCents ? `${discountPercent}% · ${labels.save.toLowerCase()} ${price(savingsCents)}` : "0%",
    LABEL_4: discountPercent ? (nl ? "Per maand na korting" : "Discounted monthly rate") : labels.monthly,
    VALUE_4: price(monthlyCents),
    TOTAL_LABEL: shipping ? (nl ? "Huur excl. vervoer" : "Rent excl. shipping") : (nl ? "Totale huurprijs" : "Rental total"),
    TOTAL_PRICE: price(totalCents),
  };
}

async function post(key: string, body: Record<string, unknown>) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "User-Agent": "art33/1.0",
    },
    body: JSON.stringify(body),
  });
  if (response.ok) return;
  const payload = await response.json().catch(() => null);
  const message = payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string"
    ? payload.message : "Resend refused the email";
  throw new Error(message);
}

export async function deliverEnquiry(enquiry: EnquiryMail, site: string) {
  const key = process.env.RESEND_API_KEY;
  const gallery = process.env.GALLERY_EMAIL;
  const origin = site.replace(/\/+$/, "");
  const variables = enquiryVariables(enquiry, origin);
  if (!key || !gallery || !variables) {
    console.error("Enquiry email was not sent.");
    return;
  }
  const from = process.env.RESEND_FROM || "ART33 <onboarding@resend.dev>";
  try {
    await post(key, {
      from,
      to: [enquiry.email],
      reply_to: gallery,
      subject: variables.SUBJECT_LINE,
      template: { id: "enquiry-confirmation", variables },
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Enquiry email failed.");
  }
}
