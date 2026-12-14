import { test } from "node:test";
import assert from "node:assert/strict";
import { rentalQuote, rentAnswer, seededPricing, seededTiers, validDuration, validStartDate, todayInAmsterdam } from "../lib/rental.ts";
import { money } from "../lib/i18n.ts";

const rents = [65, 50, 80, 35, 70, 85, 55, 40, 30];
const quote = (rent, months, pricing = seededPricing) => rentalQuote(rent, months, seededTiers, pricing);

test("the correct discount applies to the whole term at each boundary", () => {
  for (const [months, percent] of [[1, 0], [2, 0], [3, 5], [5, 5], [6, 10], [11, 10], [12, 15], [13, 15]]) {
    for (const rent of rents) {
      const result = quote(rent, months);
      assert.equal(result.discountPercent, percent);
      assert.equal(result.totalEUR, rent * months * (100 - percent) / 100);
      assert.equal(result.savingsEUR, rent * months * percent / 100);
    }
  }
});

test("fractional rates keep their cents in both languages", () => {
  const result = quote(65, 6);
  assert.equal(result.totalEUR, 351);
  assert.equal(result.savingsEUR, 39);
  assert.equal(money(result.monthlyEUR, "en"), "€58.50");
  assert.match(money(result.monthlyEUR, "nl"), /^€\s58,50$/);
});

test("rounding to the euro can differ when it is applied once per month or once on the total", () => {
  const perMonth = quote(65, 6, { roundToCents: 100, roundMode: "half_up", roundApply: "per_month" });
  const onTotal = quote(65, 6, { roundToCents: 100, roundMode: "half_up", roundApply: "on_total" });
  assert.equal(perMonth.monthlyEUR, 59);
  assert.equal(perMonth.totalEUR, 354);
  assert.equal(onTotal.totalEUR, 351);
  assert.equal(quote(65, 6, { roundToCents: 100, roundMode: "down", roundApply: "per_month" }).monthlyEUR, 58);
  assert.equal(quote(65, 6, { roundToCents: 100, roundMode: "up", roundApply: "per_month" }).monthlyEUR, 59);
});

test("the rent explanation follows the stored breaks", () => {
  assert.match(rentAnswer("en", seededTiers), /5% off for 3 months or more, 10% from 6 months and 15% from 12 months/);
  assert.match(rentAnswer("nl", seededTiers), /Vanaf 3 maanden krijg je 5% korting, vanaf 6 maanden 10% en vanaf 12 maanden 15%/);
  assert.match(rentAnswer("en", [{ months: 1, discount: 0 }]), /stays the same/);
});

test("only positive whole months and real, non-past dates are valid", () => {
  for (const months of [0, -1, 0.9, NaN, "3", null, Infinity]) {
    assert.equal(validDuration(months), false);
    assert.throws(() => quote(65, months), RangeError);
  }
  assert.equal(validStartDate(todayInAmsterdam()), true);
  assert.equal(validStartDate("2000-01-01"), false);
  assert.equal(validStartDate("2099-02-29"), false);
  assert.equal(validStartDate("2099-03-01"), true);
});
