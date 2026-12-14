import { test } from "node:test";
import assert from "node:assert/strict";
import { copy } from "../lib/i18n.ts";
import { applyCopy, copyPages, defaultText, paragraphs } from "../lib/copy-text.mjs";

test("the old room view and standard black frame never label an individual frame", () => {
  for (const [base, label, material] of [
    [copy.nl, "In de woonkamer", "Matzwart hout, op maat gemaakt"],
    [copy.en, "In a room", "Made to measure in matte black wood"],
  ]) {
    const result = applyCopy(base, [{ key: "views.1", value: label }, { key: "frameText", value: material }]);
    assert.equal(result.views[1], base.views[1]);
    assert.equal(result.frameText, base.frameText);
  }
});

test("every visitor string belongs to one admin page", () => {
  const scalars = Object.entries(copy.en).filter(([, value]) => typeof value === "string").map(([key]) => key);
  const keys = copyPages.flatMap((page) => page.fields.map((field) => field.key));
  assert.equal(new Set(keys).size, keys.length);
  for (const key of scalars) assert.ok(keys.includes(key), key);
  for (const key of ["story", "sizes.0", "sizes.1", "sizes.2", "views.0", "views.1", "views.2", "views.3"]) {
    assert.ok(keys.includes(key), key);
  }
  assert.equal(copy.en.questions.length, copy.nl.questions.length);
  assert.equal(defaultText(copy.nl, "story"), copy.nl.story.join("\n\n"));
  assert.equal(defaultText(copy.en, "views.1"), copy.en.views[1]);
});

test("saved text replaces the original and a question list replaces the whole list", () => {
  const changed = applyCopy(copy.en, [
    { key: "title", value: "New title" },
    { key: "views.0", value: "Frame" },
    { key: "story", value: "First paragraph.\n\nSecond paragraph." },
    { key: "ignored", value: "no" },
  ], [["One?", "Yes."]]);
  assert.equal(changed.title, "New title");
  assert.equal(changed.views[0], "Frame");
  assert.equal(changed.views[1], copy.en.views[1]);
  assert.deepEqual(changed.story, ["First paragraph.", "Second paragraph."]);
  assert.deepEqual(changed.questions, [["One?", "Yes."]]);
  assert.equal(copy.en.title, "The collection");
  assert.deepEqual(paragraphs(" \n\nA.\n\n\nB.\n"), ["A.", "B."]);
  const kept = applyCopy(copy.en, [{ key: "story", value: "   " }], null);
  assert.deepEqual(kept.story, copy.en.story);
  assert.deepEqual(kept.questions, copy.en.questions);
});
