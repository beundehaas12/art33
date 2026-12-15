import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveDesign } from "../lib/design.ts";

test("the public gallery remembers valid design preferences and defaults to Original", () => {
  for (const name of ["original", "atelier", "nocturne", "pop"]) {
    assert.equal(resolveDesign(name), name);
  }
  for (const value of [undefined, "", "unknown", "POP"]) {
    assert.equal(resolveDesign(value), "original");
  }
});
