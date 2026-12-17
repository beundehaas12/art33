import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { copy } from "../lib/i18n.ts";
import { deliverContact, deliverEnquiry, enquiryVariables, noticeVariables } from "../lib/enquiry-mail.ts";

const text = (language = "en") => copy[language];

const buy = {
  language: "en",
  name: "Ada",
  email: "ada@example.com",
  phone: "+31 6 12345678",
  message: "Can you deliver it?",
  choice: "buy",
  workTitle: "Pink Noise",
  artist: "Léa Moreau",
  priceCents: 240000,
};

const artwork = {
  slug: "static", medium: "Acrylic on canvas", year: 2025, dimensions: "80 × 100 cm",
  photo: "https://images.example.com/preview.webp", frame: "White with a pink accent",
};
const site = "https://gallery.example.com";
const rent = {
  ...buy, artwork, choice: "rent", language: "nl", priceCents: null, months: 6,
  monthlyCents: 5850, totalCents: 35100, savingsCents: 3900, discountPercent: 10, preferredStart: "2027-03-01",
};

test("the published template distinguishes free pickup and a shipping quote", () => {
  const pickup = enquiryVariables({ ...buy, artwork, deliveryMethod: "pickup" }, site, text());
  assert.match(pickup.DELIVERY_NOTE, /Pickup is free/);
  assert.match(pickup.PROMISE, /48 hours/);
  assert.equal(pickup.GREETING, "Hi");
  assert.equal(pickup.GIVEN_NAME, "Ada");
  const shipping = enquiryVariables({ ...rent, deliveryMethod: "shipping" }, site, text("nl"));
  assert.match(shipping.DELIVERY_NOTE, /offerte/);
  assert.match(shipping.TOTAL_LABEL, /excl. vervoer/);
  assert.match(shipping.TOTAL_PRICE, /351/);
});

test("the pasted HTML has a complete string variable set for every enquiry", () => {
  const html = readFileSync(new URL("../emails/enquiry.html", import.meta.url), "utf8");
  const keys = new Set([...html.matchAll(/\{\{\{(\w+)\}\}\}/g)].map(match => match[1]));
  for (const language of ["nl", "en"]) {
    for (const request of [buy, rent]) {
      const variables = enquiryVariables({ ...request, language, artwork }, site, text(language));
      assert.deepEqual(new Set(Object.keys(variables)), keys);
      assert.ok(Object.values(variables).every(value => typeof value === "string" && value));
      assert.equal(variables.ARTWORK_URL, artwork.photo);
      assert.equal(variables.WORK_URL, site + "/work/static");
      assert.match(variables.PROMISE, language === "nl" ? /binnen 48 uur/ : /within 48 hours/);
      assert.equal(variables.GREETING, language === "nl" ? "Hoi" : "Hi");
      assert.equal(variables.GIVEN_NAME, "Ada");
      assert.match(variables.INTRO, language === "nl" ? /^We hebben/ : /^We’ve received/);
      assert.match(variables.PAYMENT, language === "nl" ? /betaling/ : /payment/);
    }
  }
});

test("the confirmation uses the quoted rent, savings and preferred start", () => {
  const values = enquiryVariables(rent, site, text("nl"));
  assert.equal(values.VALUE_1, "6 maanden");
  assert.equal(values.VALUE_2, "1 maart 2027");
  assert.match(values.VALUE_3, /10% · je bespaart €\s?39/);
  assert.match(values.VALUE_4, /€\s?58,50/);
  assert.match(values.TOTAL_PRICE, /€\s?351/);
  const single = enquiryVariables({ ...rent, months: 1, preferredStart: null, discountPercent: 0, savingsCents: 0 }, site, text("nl"));
  assert.equal(single.VALUE_1, "1 maand");
  assert.equal(single.VALUE_2, "In overleg");
  assert.equal(single.VALUE_3, "0%");
});

test("saved email text replaces the confirmation sentences", () => {
  const custom = { ...text(), mailGreeting: "Hello {name},", mailIntroBuy: "Your request for {work} is in." };
  const values = enquiryVariables({ ...buy, artwork, workTitle: "Pink <Noise>" }, site, custom);
  assert.equal(values.GREETING, "Hello");
  assert.equal(values.GIVEN_NAME, "Ada");
  assert.equal(values.INTRO, "Your request for Pink &lt;Noise&gt; is in.");
  assert.equal(values.SUBJECT_LINE, "We received your request for Pink &lt;Noise&gt;");
});

test("the gallery notice fills every variable in its template", () => {
  const html = readFileSync(new URL("../emails/enquiry-notification.html", import.meta.url), "utf8");
  const keys = new Set([...html.matchAll(/\{\{\{(\w+)\}\}\}/g)].map(match => match[1]));
  const notice = noticeVariables({
    ...buy, artwork, id: "enq-1", phone: null, message: "  ",
    delivery: { method: "shipping", address: {
      street: "Keizersgracht 1", extra: "", postcode: "1015 CJ", city: "Amsterdam", country: "NL",
    } },
  }, site, text());
  assert.deepEqual(new Set(Object.keys(notice)), keys);
  assert.ok(Object.values(notice).every(value => typeof value === "string" && value));
  assert.equal(notice.VISITOR_PHONE, "Not given");
  assert.equal(notice.NOTE, "No message");
  assert.equal(notice.DELIVERY, "Keizersgracht 1, 1015 CJ Amsterdam, Netherlands");
  assert.equal(notice.ADMIN_URL, site + "/admin/enquiries?open=enq-1");
  assert.equal(notice.REQUEST_TYPE, "Buy");
});

test("a contact message fills the gallery template and is not stored", async t => {
  const html = readFileSync(new URL("../emails/contact-notification.html", import.meta.url), "utf8");
  const keys = new Set([...html.matchAll(/\{\{\{(\w+)\}\}\}/g)].map(match => match[1]));
  const messages = [];
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    messages.push(JSON.parse(options.body));
    return new Response("{}", { status: 200 });
  });
  t.after(() => t.mock.restoreAll());
  process.env.RESEND_API_KEY = "re_test";
  process.env.GALLERY_EMAIL = "gallery@example.com";
  const sent = await deliverContact({
    name: "Ada <script>", email: "ada@example.com", phone: null, message: "Can you deliver?",
  }, site);
  assert.equal(sent, true);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].template.id, "contact-notification");
  assert.equal(messages[0].to[0], "gallery@example.com");
  assert.equal(messages[0].reply_to, "ada@example.com");
  assert.deepEqual(new Set(Object.keys(messages[0].template.variables)), keys);
  assert.equal(messages[0].template.variables.VISITOR_NAME, "Ada &lt;script&gt;");
  assert.equal(messages[0].template.variables.VISITOR_PHONE, "Not given");
  assert.equal(messages[0].template.variables.MESSAGE, "Can you deliver?");
});

test("a buy or rent enquiry sends the visitor confirmation and the gallery notice", async t => {
  const messages = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    messages.push(JSON.parse(init.body));
    return new Response("{}");
  });
  const original = process.env;
  process.env = { ...original, RESEND_API_KEY: "test", GALLERY_EMAIL: "gallery@example.com" };
  t.after(() => { process.env = original; });
  await deliverEnquiry({ ...rent, id: "enq-1", deliveryMethod: "pickup" }, site, text("nl"), text());
  assert.equal(messages.length, 2);
  assert.equal(messages[0].template.id, "enquiry-confirmation");
  assert.equal(messages[0].to[0], rent.email);
  assert.equal(messages[1].template.id, "enquiry-notification");
  assert.equal(messages[1].to[0], "gallery@example.com");
  assert.equal(messages[1].reply_to, rent.email);
  assert.equal(messages[1].template.variables.DELIVERY, "Pickup");
  assert.equal(messages[1].template.variables.ADMIN_URL, site + "/admin/enquiries?open=enq-1");
  assert.equal(messages[0].template.variables.ARTWORK_URL, artwork.photo);
  assert.equal(messages[0].template.variables.LOGO_URL, site + "/email/art33.png");
  assert.equal(messages[0].template.variables.HEADING_URL, site + "/email/thanks-nl.png");
  assert.equal(messages[0].reply_to, "gallery@example.com");
  assert.equal(messages[0].text, undefined);
  assert.equal(messages[0].html, undefined);
});
