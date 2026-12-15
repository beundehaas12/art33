import { test } from "node:test";
import assert from "node:assert/strict";
import { copy } from "../lib/i18n.ts";
import { footerPages } from "../lib/site.ts";
import { applyCopy, copyPages, defaultText, paragraphs } from "../lib/copy-text.mjs";

test("the footer only links published pages with both localized titles", () => {
  const privacy = [
    { slug: "privacy", locale: "en", title: "Privacy policy", published: true },
    { slug: "privacy", locale: "nl", title: "Privacyverklaring", published: true },
  ];
  assert.deepEqual(footerPages([]), []);
  assert.deepEqual(footerPages([privacy[0]]), []);
  assert.deepEqual(footerPages([privacy[0], { ...privacy[1], published: false }]), []);
  const cookies = privacy.map(row => ({ ...row, slug: "cookies", title: "Cookies" }));
  assert.deepEqual(footerPages([...cookies, ...privacy]), [
    { slug: "privacy", nl: "Privacyverklaring", en: "Privacy policy" },
    { slug: "cookies", nl: "Cookies", en: "Cookies" },
  ]);
});

test("a saved label replaces the bundled text", () => {
  const result = applyCopy(copy.en, [
    { key: "views.1", value: "In a room" },
    { key: "frameText", value: "Made to measure in matte black wood" },
  ]);
  assert.equal(result.views[1], "In a room");
  assert.equal(result.frameText, "Made to measure in matte black wood");
});

test("Dutch and English expose the same fields", () => {
  const keys = (value) => Object.keys(value).sort();
  assert.deepEqual(keys(copy.en), keys(copy.nl));
  for (const key of keys(copy.en)) {
    assert.equal(Array.isArray(copy.en[key]), Array.isArray(copy.nl[key]), key);
    if (Array.isArray(copy.en[key])) assert.equal(copy.en[key].length, copy.nl[key].length, key);
  }
  for (const page of copyPages) assert.ok(page.fields.length * 2 <= 400, page.slug);
});

test("every visitor string belongs to one admin page", () => {
  const scalars = Object.entries(copy.en).filter(([, value]) => typeof value === "string").map(([key]) => key);
  const keys = copyPages.flatMap((page) => page.fields.map((field) => field.key));
  assert.equal(new Set(keys).size, keys.length);
  for (const key of scalars) assert.ok(keys.includes(key), key);
  assert.ok(keys.includes("story"));
  for (const [key, value] of Object.entries(copy.en)) {
    if (key === "questions" || key === "story" || !Array.isArray(value)) continue;
    value.forEach((_, index) => assert.ok(keys.includes(`${key}.${index}`), `${key}.${index}`));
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
