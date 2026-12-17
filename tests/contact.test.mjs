import { test } from "node:test";
import assert from "node:assert/strict";
import { galleryAddress, validPhone } from "../lib/contact.ts";

test("the gallery address is a bare mailbox", () => {
  assert.equal(galleryAddress("ada@example.com"), "ada@example.com");
  assert.equal(galleryAddress(" ART33 <ada@example.com> "), "ada@example.com");
  assert.equal(galleryAddress("not an email"), "");
  assert.equal(galleryAddress(undefined), "");
});

test("the optional phone number supports local and international formatting", () => {
  for (const phone of ["", "  ", "06 12345678", "+31 (0)6 1234 5678", "020-123.45.67", "+44 20 7946 0000"]) {
    assert.equal(validPhone(phone), true, phone);
  }
  for (const phone of ["abc", "0123", "123456text", "123+123", "123456\n000", "1".repeat(42)]) {
    assert.equal(validPhone(phone), false, phone);
  }
});
