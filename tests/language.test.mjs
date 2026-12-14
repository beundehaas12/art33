import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveLanguage } from "../lib/i18n.ts";

test("the gallery defaults to Dutch and honours an explicit English preference", () => {
  for (const value of [undefined, "", "nl", "invalid"]) {
    assert.equal(resolveLanguage(value), "nl");
  }
  assert.equal(resolveLanguage("en"), "en");
});
