import test from "node:test";
import assert from "node:assert/strict";
import {
  addressLines, deliveryColumns, deliveryFromRow, parseDelivery,
} from "../lib/checkout.ts";

const address = { street: "Keizersgracht 1", city: "Amsterdam", postcode: "1015 CJ", country: "NL", extra: "2 hoog" };
const shipping = { method: "shipping", address };

test("pickup discards any leftover address and shipping costs cannot be supplied by the visitor", () => {
  assert.deepEqual(parseDelivery({ ...shipping, method: "pickup", cost: 50 }), { method: "pickup" });
  assert.deepEqual(parseDelivery({ ...shipping, cost: 0 }), shipping);
  assert.equal(parseDelivery({ method: "other" }), null);
  assert.equal(parseDelivery(undefined), null);
});

test("shipping requires a valid country and a complete address", () => {
  for (const bad of [{ country: "BE" }, { country: "ZZ" }, { city: " " }, { street: "x".repeat(121) }, { postcode: 2000 }, { extra: "a\nb" }]) {
    assert.equal(parseDelivery({ method: "shipping", address: { ...address, ...bad } }), null);
  }
  assert.deepEqual(parseDelivery(shipping), shipping);
  assert.equal(addressLines(address, "nl"), "Keizersgracht 1\n2 hoog\n1015 CJ Amsterdam\nNederland");
  assert.equal(addressLines(address, "en"), "Keizersgracht 1\n2 hoog\n1015 CJ Amsterdam\nNetherlands");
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
