import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { emptyFrame, movePhoto, readDescription, validPlan, writeDescription } from "../lib/photography.ts";
import { sampleFor, samplePhotos } from "../lib/sample-photos.ts";

test("frame details and close-up reference round-trip independently of photo order", () => {
  const frame = { material: "Eikenhout", finish: "Geolied · naturel" };
  const framePhoto = "work-id/photo-id/canvas.webp";
  const description = "Aan de kust.\nLumière d’été.";
  const stored = writeDescription(description, frame, framePhoto);
  assert.deepEqual(readDescription(stored), { description, frame, framePhoto });
  for (const text of [description, "{paint}", '{"format":"unrelated"}']) {
    assert.equal(writeDescription(text, emptyFrame, ""), text);
    assert.deepEqual(readDescription(text), { description: text, frame: emptyFrame, framePhoto: "" });
  }
});

test("a cover can move without losing the close-up or mutating the original selection", () => {
  const saved = ["canvas", "corner", "room"];
  const order = movePhoto(saved, 2, 0);
  assert.deepEqual(saved, ["canvas", "corner", "room"]);
  assert.deepEqual(order, ["room", "canvas", "corner"]);
  assert.ok(validPlan({ order, detail: "corner", removed: [] }, saved, []));
  assert.ok(validPlan({ order: ["new", "corner"], detail: "corner", removed: ["canvas", "room"] }, saved, ["new"]));
  assert.ok(validPlan({ order: [], detail: "", removed: saved }, saved, []));
});

test("invalid references, stale selections, duplicates and oversized galleries are rejected", () => {
  const check = (order, removed = [], detail = "", added = []) =>
    validPlan({ order, removed, detail }, ["a", "b"], added);
  assert.equal(check(["a"]), false);
  assert.equal(check(["a", "unknown"]), false);
  assert.equal(check(["a", "b"], [], "missing"), false);
  assert.equal(check(["a"], ["b"], "b"), false);
  assert.equal(check(["a", "b"], ["a"]), false);
  assert.equal(check(["a", "b", "c", "unknown"], [], "", ["c", "c"]), false);
  assert.equal(check(["a", "b", ""], [], "", [""]), false);
  const extra = Array.from({ length: 11 }, (_, i) => "new-" + i);
  assert.equal(check(["a", "b", ...extra], [], "", extra), false);
});

test("all nine sample covers and close-ups have both image sizes and retain the original painting", () => {
  const canvas = { image: "original", preview: "small" };
  const slugs = ["king", "static", "after-hours", "stray", "bodega", "crossing", "night-bus", "love-louder", "mischief"];
  for (const slug of slugs) {
    const photos = samplePhotos(slug, canvas);
    assert.deepEqual(photos.map(p => p.kind), ["cover", "detail", "texture", "canvas"]);
    assert.ok(photos[0].sampleFrame.outer, slug);
    assert.equal(photos[3].image, canvas.image);
    for (const p of photos.slice(0, 2)) {
      const base = "/images/frame-" + p.sampleFrame?.asset;
      const paths = p.sampleFrame ? [base + ".webp", base + "-preview.webp"] : [p.image, p.preview];
      for (const path of paths) assert.ok(existsSync(new URL("../public" + path, import.meta.url)), path);
    }
  }
});

test("new photography and frame data replace sample images even with the same title", () => {
  const original = "abc123/canvas.webp";
  const uploaded = "abc123/abc456/canvas.webp";
  const demo = (paths, frame = emptyFrame, closeUp = "") =>
    sampleFor("static", "Pink Noise", "Léa Moreau", paths, frame, closeUp);
  assert.ok(demo([original]));
  assert.equal(demo([uploaded]), undefined);
  assert.equal(demo([original, uploaded]), undefined);
  assert.equal(demo([original], { ...emptyFrame, material: "Oak" }), undefined);
  assert.equal(demo([original], emptyFrame, original), undefined);
  assert.equal(sampleFor("static", "Pink Noise", "Another painter", [original], emptyFrame, ""), undefined);
});
