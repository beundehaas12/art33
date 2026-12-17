import test from "node:test";
import assert from "node:assert/strict";
import {
  addressLines, countryOptions, deliveryColumns, deliveryFromRow, matchingCountries, parseDelivery,
} from "../lib/checkout.ts";

const address = { street: "Teststraat 11", city: "Antwerpen", postcode: "2000", country: "BE", extra: "Bus 2" };
const shipping = { method: "shipping", address };

test("country lookup works in both languages and keeps the selected country first", () => {
  for (const language of ["en", "nl"]) {
    const options = countryOptions(language);
    const matches = term => matchingCountries(options, term, "FR");
    assert.equal(matches("")[0].code, "FR");
    assert.equal(new Set(matches("").map(item => item.code)).size, options.length);
    assert.equal(matches("belgie")[0].code, "BE");
    assert.equal(matches("belgium")[0].code, "BE");
    assert.equal(matches(" DE ")[0].code, "DE");
    assert.equal(matches("UK")[0].code, "GB");
    assert.deepEqual(matches("nonsense"), []);
  }
});

test("pickup discards any leftover address and shipping costs cannot be supplied by the visitor", () => {
  assert.deepEqual(parseDelivery({ ...shipping, method: "pickup", cost: 50 }), { method: "pickup" });
  assert.deepEqual(parseDelivery({ ...shipping, cost: 0 }), shipping);
  assert.equal(parseDelivery({ method: "other" }), null);
  assert.equal(parseDelivery(undefined), null);
});

test("shipping requires a valid country and a complete address", () => {
  for (const bad of [{ country: "ZZ" }, { city: " " }, { street: "x".repeat(121) }, { postcode: 2000 }, { extra: "a\nb" }]) {
    assert.equal(parseDelivery({ method: "shipping", address: { ...address, ...bad } }), null);
  }
  assert.equal(addressLines(address, "nl"), "Teststraat 11\nBus 2\n2000 Antwerpen\nBelgië");
  assert.equal(addressLines(address, "en"), "Teststraat 11\nBus 2\n2000 Antwerpen\nBelgium");
});

test("delivery columns store a shipping address and keep pickup empty", () => {
  const columns = deliveryColumns(shipping);
  assert.deepEqual(columns, {
    delivery_method: "shipping",
    address_street: address.street,
    address_extra: address.extra,
    address_postcode: address.postcode,
    address_city: address.city,
    address_country: address.country,
  });
  assert.deepEqual(deliveryFromRow(columns), shipping);
  const blankExtra = deliveryColumns({ method: "shipping", address: { ...address, extra: "" } });
  assert.equal(blankExtra.address_extra, null);
  assert.deepEqual(deliveryFromRow(blankExtra), { method: "shipping", address: { ...address, extra: "" } });
  const pickup = deliveryColumns({ method: "pickup" });
  assert.deepEqual(pickup, {
    delivery_method: "pickup",
    address_street: null,
    address_extra: null,
    address_postcode: null,
    address_city: null,
    address_country: null,
  });
  assert.deepEqual(deliveryFromRow(pickup), { method: "pickup" });
  assert.equal(deliveryFromRow(deliveryColumns(null)), null);
});
