import { test } from "node:test";
import assert from "node:assert/strict";
import { rentalQuote, validDuration, validStartDate, todayInAmsterdam } from "../lib/rental.ts";
import { works } from "../lib/collection.ts";
import { money } from "../lib/i18n.ts";

test("the correct discount applies to the whole term at each boundary", () => {
  for (const [months, percent] of [[1,0], [2,0], [3,5], [5,5], [6,10], [11,10], [12,15], [13,15]]) {
    for (const { rent } of works) {
      const result = rentalQuote(rent, months);
      assert.equal(result.discountPercent, percent);
      assert.equal(result.totalEUR, rent * months * (100 - percent) / 100);
      assert.equal(result.savingsEUR, rent * months * percent / 100);
    }
  }
});

test("fractional rates keep their cents in both languages", () => {
  const quote = rentalQuote(65, 6);
  assert.equal(quote.totalEUR, 351);
  assert.equal(quote.savingsEUR, 39);
  assert.equal(money(quote.monthlyEUR,"en"), "€58.50");
  assert.match(money(quote.monthlyEUR,"nl"), /^€\s58,50$/);
});

test("only positive whole months and real, non-past dates are valid", () => {
  for (const months of [0, -1, 0.9, NaN, "3", null, Infinity]) {
    assert.equal(validDuration(months), false);
    assert.throws(() => rentalQuote(65, months), RangeError);
  }
  assert.equal(validStartDate(todayInAmsterdam()), true);
  assert.equal(validStartDate("2000-01-01"), false);
  assert.equal(validStartDate("2099-02-29"), false);
  assert.equal(validStartDate("2099-03-01"), true);
});
