import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deliverEnquiry, enquiryVariables } from "../lib/enquiry-mail.ts";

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
  const pickup = enquiryVariables({ ...buy, artwork, deliveryMethod: "pickup" }, site);
  assert.match(pickup.PROMISE, /Pickup is free/);
  assert.match(pickup.PROMISE, /48 hours/);
  const shipping = enquiryVariables({ ...rent, deliveryMethod: "shipping" }, site);
  assert.match(shipping.PROMISE, /offerte/);
  assert.match(shipping.TOTAL_LABEL, /excl. vervoer/);
  assert.match(shipping.TOTAL_PRICE, /351/);
});

test("the pasted HTML has a complete string variable set for every enquiry", () => {
  const html = readFileSync(new URL("../emails/enquiry.html", import.meta.url), "utf8");
  const keys = new Set([...html.matchAll(/\{\{\{(\w+)\}\}\}/g)].map(match => match[1]));
  for (const language of ["nl", "en"]) {
    for (const request of [buy, rent]) {
      const variables = enquiryVariables({ ...request, language, artwork }, site);
      assert.deepEqual(new Set(Object.keys(variables)), keys);
      assert.ok(Object.values(variables).every(value => typeof value === "string" && value));
      assert.equal(variables.ARTWORK_URL, artwork.photo);
      assert.equal(variables.WORK_URL, site + "/work/static");
      assert.match(variables.PROMISE, language === "nl" ? /binnen 48 uur/ : /within 48 hours/);
    }
  }
});

test("the confirmation uses the quoted rent, savings and preferred start", () => {
  const values = enquiryVariables(rent, site);
  assert.equal(values.VALUE_1, "6 maanden");
  assert.equal(values.VALUE_2, "1 maart 2027");
  assert.match(values.VALUE_3, /10% · je bespaart €\s?39/);
  assert.match(values.VALUE_4, /€\s?58,50/);
  assert.match(values.TOTAL_PRICE, /€\s?351/);
  const single = enquiryVariables({ ...rent, months: 1, preferredStart: null, discountPercent: 0, savingsCents: 0 }, site);
  assert.equal(single.VALUE_1, "1 maand");
  assert.equal(single.VALUE_2, "In overleg");
  assert.equal(single.VALUE_3, "0%");
});

test("a buy or rent enquiry sends only the published template", async t => {
  const messages = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    messages.push(JSON.parse(init.body));
    return new Response("{}");
  });
  const original = process.env;
  process.env = { ...original, RESEND_API_KEY: "test", GALLERY_EMAIL: "gallery@example.com" };
  t.after(() => { process.env = original; });
  await deliverEnquiry(rent, site);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].template.id, "enquiry-confirmation");
  assert.equal(messages[0].to[0], rent.email);
  assert.equal(messages[0].template.variables.ARTWORK_URL, artwork.photo);
  assert.equal(messages[0].template.variables.LOGO_URL, site + "/email/art33.png");
  assert.equal(messages[0].template.variables.HEADING_URL, site + "/email/thanks-nl.png");
  assert.equal(messages[0].reply_to, "gallery@example.com");
  assert.equal(messages[0].text, undefined);
  assert.equal(messages[0].html, undefined);
});
