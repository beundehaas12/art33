export const rentalTiers = [
  { months: 1, discount: 0 },
  { months: 3, discount: 5 },
  { months: 6, discount: 10 },
  { months: 12, discount: 15 },
] as const;

export function validDuration(months: unknown): months is number {
  return typeof months === "number" && Number.isInteger(months) && months >= 1 && months <= 999;
}

export function rentalQuote(baseMonthlyEUR: number, months: number) {
  if (!validDuration(months)) throw new RangeError("Invalid rental duration");
  const { discount } = rentalTiers.findLast((tier) => months >= tier.months)!;
  // Round once per month in cents, then apply that rate to the full term.
  const baseCents = Math.round(baseMonthlyEUR * 100);
  const monthlyCents = Math.round(baseCents * (100 - discount) / 100);
  return {
    months, baseMonthlyEUR, discountPercent: discount,
    monthlyEUR: monthlyCents / 100,
    totalEUR: months * monthlyCents / 100,
    savingsEUR: months * (baseCents - monthlyCents) / 100,
  };
}

export type RentalQuote = ReturnType<typeof rentalQuote>;

export function todayInAmsterdam() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());
}

export function validStartDate(date: unknown) {
  return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    date >= todayInAmsterdam() && Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date;
}
