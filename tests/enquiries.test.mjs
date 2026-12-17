import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultFilters, enquiryType, filterEnquiries, typeLabels } from "../lib/enquiries.ts";

const choices = ["buy", "rent", null, "availability", "similar"];
const messages = choices.map((choice, i) => ({
  type: enquiryType(choice),
  status: i % 2 === 0 ? "new" : "closed",
  name: "Sender " + i,
  email: i + "@example.test",
  artwork: choice ? "Blue sky" : null,
  artist: choice ? "Eva" : null,
  message: choice ? "" : "Can you deliver to Delft?",
}));

test("enquiries use the original request for both their badge and category", () => {
  assert.deepEqual(messages.map(row => typeLabels[row.type]), ["Buy", "Rent", "Contact", "Availability", "Similar works"]);
  const { counts } = filterEnquiries(messages, defaultFilters);
  assert.deepEqual(counts, { all: 5, buy: 1, rent: 1, contact: 1, availability: 1, similar: 1 });
  for (const row of messages) {
    assert.deepEqual(filterEnquiries(messages, { ...defaultFilters, type: row.type }).matches, [row]);
  }
});

test("segment counts respect status and search even when the selected category is empty", () => {
  const { counts, matches } = filterEnquiries(messages, { ...defaultFilters, type: "rent", status: "new", query: " SKY " });
  assert.deepEqual(matches, []);
  assert.deepEqual(counts, { all: 2, buy: 1, rent: 0, contact: 0, availability: 0, similar: 1 });
  assert.deepEqual(filterEnquiries(messages, { ...defaultFilters, query: "delft" }).matches, [messages[2]]);
});

test("search matches the shipping address", () => {
  const shipped = { ...messages[0], message: "", address: "Keizersgracht 1 1015 CJ Amsterdam Netherlands NL" };
  assert.deepEqual(filterEnquiries([shipped], { ...defaultFilters, query: "1015 cj" }).matches, [shipped]);
  assert.deepEqual(filterEnquiries([shipped], { ...defaultFilters, query: "netherlands" }).matches, [shipped]);
});

test("oldest first leaves the original inbox order intact", () => {
  const original = [...messages];
  const result = filterEnquiries(messages, { ...defaultFilters, oldestFirst: true });
  assert.deepEqual(result.matches, [...original].reverse());
  assert.deepEqual(messages, original);
});
