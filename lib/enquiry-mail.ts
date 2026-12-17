import type { Language } from "./i18n";
import type { Delivery } from "./checkout";

export type EnquiryMail = {
  id?: string;
  language: Language;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  choice: "buy" | "rent";
  delivery?: Delivery;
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

export type MailText = {
  mailSubject: string;
  mailGreeting: string;
  mailIntroBuy: string;
  mailIntroRent: string;
  mailPromise: string;
  mailShipping: string;
  mailPickup: string;
  mailPayment: string;
  mailBuyType: string;
  mailRentType: string;
  mailHeading: string;
  mailViewWork: string;
  mailFrame: string;
  mailQuestion: string;
  mailReply: string;
  mailOriginal: string;
  mailFrameFallback: string;
  mailYear: string;
  mailMedium: string;
  mailDimensions: string;
  mailFrameLabel: string;
  mailBuyTotal: string;
  mailBuyShipping: string;
  mailRentPeriod: string;
  mailMonth: string;
  mailMonths: string;
  mailStart: string;
  mailStartOpen: string;
  mailDiscount: string;
  mailSave: string;
  mailMonthly: string;
  mailMonthlyDiscount: string;
  mailRentTotal: string;
  mailRentShipping: string;
  mailNoticeSubject: string;
  mailNoticeIntro: string;
  mailNoticeBuy: string;
  mailNoticeRent: string;
  mailNoticePhone: string;
  mailNoticeEmpty: string;
  mailNoticePickup: string;
  mailNoticeShipping: string;
};

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(name|visitor|work|choice)\}/g, (_, key: string) =>
    (values[key] ?? "").replace(/[&<>]/g, (char) => char === "&" ? "&amp;" : char === "<" ? "&lt;" : "&gt;"))
    .replace(/\s+,/g, ",").replace(/[ \t]{2,}/g, " ").trim();
}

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
export function enquiryVariables(enquiry: EnquiryMail, site: string, text: MailText) {
  const art = enquiry.artwork;
  if (!art || !art.photo) return null;
  const renting = enquiry.choice === "rent";
  const price = (cents: number) => euros(cents, enquiry.language);
  const frame = art.frame || text.mailFrameFallback;
  const first = enquiry.name.trim().split(/\s+/)[0] ?? "";
  const given = /^[\p{L}\p{M}’'-]{1,40}$/u.test(first) ? first : enquiry.name.trim();
  const greeting = fill(text.mailGreeting.replace(/\{name\}/g, ""), {}).replace(/,\s*$/, "").trim();
  const intro = fill(renting ? text.mailIntroRent : text.mailIntroBuy, { work: enquiry.workTitle });
  const promise = text.mailPromise.trim();
  const shipping = enquiry.deliveryMethod === "shipping";
  const deliveryNote = (shipping ? text.mailShipping : text.mailPickup).trim();
  const payment = text.mailPayment.trim();
  const givenName = fill("{name}", { name: given });
  if (!greeting || !givenName || !intro || !promise || !deliveryNote || !payment) return null;
  const common = {
    LANGUAGE: enquiry.language,
    SUBJECT_LINE: fill(text.mailSubject, { work: enquiry.workTitle }),
    PREVIEW_TEXT: promise,
    GALLERY_URL: site,
    LOGO_URL: site + "/email/art33.png",
    HEADING_URL: site + "/email/thanks-" + enquiry.language + ".png",
    HEADING: text.mailHeading,
    GREETING: greeting,
    GIVEN_NAME: givenName,
    INTRO: intro,
    PROMISE: promise,
    DELIVERY_NOTE: deliveryNote,
    PAYMENT: payment,
    ARTWORK_URL: art.photo.startsWith("/") ? site + art.photo : art.photo,
    WORK_URL: site + "/work/" + encodeURIComponent(art.slug),
    WORK_TITLE: enquiry.workTitle,
    ARTIST: enquiry.artist,
    VIEW_WORK: text.mailViewWork,
    FRAME_NOTE: text.mailFrame,
    QUESTION: text.mailQuestion,
    REPLY_NOTE: text.mailReply,
  };
  if (!common.SUBJECT_LINE) return null;
  if (!renting) {
    if (enquiry.priceCents == null) return null;
    return {
      ...common,
      REQUEST_TYPE: text.mailBuyType,
      ART_INFO: text.mailOriginal,
      LABEL_1: text.mailYear, VALUE_1: String(art.year),
      LABEL_2: text.mailMedium, VALUE_2: art.medium,
      LABEL_3: text.mailDimensions, VALUE_3: art.dimensions,
      LABEL_4: text.mailFrameLabel, VALUE_4: frame,
      TOTAL_LABEL: shipping ? text.mailBuyShipping : text.mailBuyTotal,
      TOTAL_PRICE: price(enquiry.priceCents),
    };
  }
  const { months, monthlyCents, totalCents, discountPercent, savingsCents, preferredStart } = enquiry;
  if (!months || monthlyCents == null || totalCents == null || discountPercent == null || savingsCents == null) return null;
  return {
    ...common,
    REQUEST_TYPE: text.mailRentType,
    ART_INFO: [art.year, art.medium, art.dimensions, art.frame].filter(Boolean).join(" · "),
    LABEL_1: text.mailRentPeriod,
    VALUE_1: `${months} ${months === 1 ? text.mailMonth : text.mailMonths}`,
    LABEL_2: text.mailStart,
    VALUE_2: preferredStart ? writtenDate(preferredStart, enquiry.language) : text.mailStartOpen,
    LABEL_3: text.mailDiscount,
    VALUE_3: savingsCents ? `${discountPercent}% · ${text.mailSave} ${price(savingsCents)}` : "0%",
    LABEL_4: discountPercent ? text.mailMonthlyDiscount : text.mailMonthly,
    VALUE_4: price(monthlyCents),
    TOTAL_LABEL: shipping ? text.mailRentShipping : text.mailRentTotal,
    TOTAL_PRICE: price(totalCents),
  };
}

// The gallery notice is English. The visitor confirmation keeps the site language.
export function noticeVariables(enquiry: EnquiryMail, site: string, text: MailText) {
  const art = enquiry.artwork;
  const visitor = enquiryVariables({ ...enquiry, language: "en" }, site, text);
  if (!art || !enquiry.id || !visitor) return null;
  const renting = enquiry.choice === "rent";
  const address = enquiry.delivery?.method === "shipping" ? enquiry.delivery.address : null;
  const region = address ? new Intl.DisplayNames("en", { type: "region" }).of(address.country) || address.country : "";
  const delivery = address
    ? [address.street, address.extra, `${address.postcode} ${address.city}`, region].filter(Boolean).join(", ")
    : enquiry.deliveryMethod === "shipping" ? text.mailNoticeShipping : text.mailNoticePickup;
  const intro = fill(text.mailNoticeIntro, {
    visitor: enquiry.name, work: enquiry.workTitle, choice: renting ? "rent" : "buy",
  });
  return {
    SUBJECT_LINE: fill(text.mailNoticeSubject, { work: enquiry.workTitle }),
    PREVIEW_TEXT: intro,
    LOGO_URL: visitor.LOGO_URL,
    ADMIN_URL: `${site}/admin/enquiries?open=${encodeURIComponent(enquiry.id)}`,
    REQUEST_TYPE: renting ? text.mailNoticeRent : text.mailNoticeBuy,
    INTRO: intro,
    ARTWORK_URL: visitor.ARTWORK_URL,
    WORK_URL: visitor.WORK_URL,
    WORK_TITLE: visitor.WORK_TITLE,
    ARTIST: visitor.ARTIST,
    ART_INFO: [art.year, art.medium, art.dimensions].filter(Boolean).join(" · ") || "Hand-painted original",
    VISITOR_NAME: enquiry.name,
    VISITOR_EMAIL: enquiry.email,
    VISITOR_PHONE: enquiry.phone?.trim() || text.mailNoticePhone,
    DELIVERY: delivery,
    TOTAL_LABEL: visitor.TOTAL_LABEL,
    TOTAL_PRICE: visitor.TOTAL_PRICE,
    NOTE: enquiry.message.trim() || text.mailNoticeEmpty,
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

function escapeText(value: string) {
  return value.replace(/[&<>]/g, (char) => char === "&" ? "&amp;" : char === "<" ? "&lt;" : "&gt;");
}

export async function deliverContact(message: {
  name: string;
  email: string;
  phone: string | null;
  message: string;
}, site: string) {
  const key = process.env.RESEND_API_KEY;
  const gallery = process.env.GALLERY_EMAIL;
  const body = message.message.trim();
  if (!key || !gallery || !body) return false;
  const preview = body.length > 120 ? body.slice(0, 117).trimEnd() + "…" : body;
  const variables = {
    SUBJECT_LINE: `New message from ${message.name}`,
    PREVIEW_TEXT: preview,
    LOGO_URL: site.replace(/\/+$/, "") + "/email/art33.png",
    VISITOR_NAME: escapeText(message.name),
    VISITOR_EMAIL: message.email,
    VISITOR_PHONE: escapeText(message.phone?.trim() || "Not given"),
    MESSAGE: escapeText(body),
  };
  try {
    await post(key, {
      from: process.env.RESEND_FROM || "ART33 <onboarding@resend.dev>",
      to: [gallery],
      reply_to: message.email,
      subject: variables.SUBJECT_LINE,
      template: { id: "contact-notification", variables },
    });
    return true;
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Contact email failed.");
    return false;
  }
}

export async function deliverEnquiry(enquiry: EnquiryMail, site: string, visitorText: MailText, noticeText: MailText) {
  const key = process.env.RESEND_API_KEY;
  const gallery = process.env.GALLERY_EMAIL;
  const origin = site.replace(/\/+$/, "");
  const variables = enquiryVariables(enquiry, origin, visitorText);
  if (!key || !gallery || !variables) {
    console.error("Enquiry email was not sent.");
    return;
  }
  const from = process.env.RESEND_FROM || "ART33 <onboarding@resend.dev>";
  const notice = noticeVariables(enquiry, origin, noticeText);
  const messages = [
    { to: enquiry.email, replyTo: gallery, id: "enquiry-confirmation", variables },
    ...(notice ? [{ to: gallery, replyTo: enquiry.email, id: "enquiry-notification", variables: notice }] : []),
  ];
  if (!notice) console.error("Enquiry notification was not sent.");
  for (const message of messages) {
    try {
      await post(key, {
        from,
        to: [message.to],
        reply_to: message.replyTo,
        subject: message.variables.SUBJECT_LINE,
        template: { id: message.id, variables: message.variables },
      });
    } catch (error) {
      console.error(error instanceof Error ? error.message : "Enquiry email failed.");
    }
  }
}
