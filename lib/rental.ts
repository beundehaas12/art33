export type RentalTier = { months: number; discount: number };
export const roundModes = ["half_up", "down", "up"] as const;
export const roundApplies = ["per_month", "on_total"] as const;
export type RoundMode = typeof roundModes[number];
export type RoundApply = typeof roundApplies[number];
export type RentalPricing = { roundToCents: 1 | 100; roundMode: RoundMode; roundApply: RoundApply };

export const seededTiers: RentalTier[] = [
  { months: 1, discount: 0 },
  { months: 3, discount: 5 },
  { months: 6, discount: 10 },
  { months: 12, discount: 15 },
];

export const seededPricing: RentalPricing = { roundToCents: 1, roundMode: "half_up", roundApply: "per_month" };

export function validDuration(months: unknown): months is number {
  return typeof months === "number" && Number.isInteger(months) && months >= 1 && months <= 999;
}

function roundToStep(cents: number, step: number, mode: RoundMode) {
  const scaled = cents / step;
  const rounded = mode === "down" ? Math.floor(scaled) : mode === "up" ? Math.ceil(scaled) : Math.round(scaled);
  return rounded * step;
}

export function rentalQuote(baseMonthlyEUR: number, months: number, tiers: readonly RentalTier[], pricing: RentalPricing) {
  if (!validDuration(months)) throw new RangeError("Invalid rental duration");
  const match = [...tiers].sort((a, b) => a.months - b.months).findLast((tier) => months >= tier.months);
  if (!match) throw new RangeError("No rental tier covers this duration");
  const discount = match.discount;
  const baseCents = Math.round(baseMonthlyEUR * 100);
  const rawMonthly = baseCents * (100 - discount) / 100;
  const totalCents = pricing.roundApply === "per_month"
    ? months * roundToStep(rawMonthly, pricing.roundToCents, pricing.roundMode)
    : roundToStep(rawMonthly * months, pricing.roundToCents, pricing.roundMode);
  const monthlyCents = pricing.roundApply === "per_month" ? totalCents / months : totalCents / months;
  return {
    months, baseMonthlyEUR, discountPercent: discount,
    monthlyEUR: monthlyCents / 100,
    totalEUR: totalCents / 100,
    savingsEUR: (months * baseCents - totalCents) / 100,
    baseMonthlyCents: baseCents,
    monthlyCents: Math.round(monthlyCents),
    totalCents,
    savingsCents: months * baseCents - totalCents,
    roundToCents: pricing.roundToCents,
    roundMode: pricing.roundMode,
    roundApply: pricing.roundApply,
  };
}

export type RentalQuote = ReturnType<typeof rentalQuote>;

export function rentAnswer(language: "en" | "nl", tiers: readonly RentalTier[]) {
  const breaks = tiers.filter((tier) => tier.months > 1 && tier.discount > 0).sort((a, b) => a.months - b.months);
  const list = (parts: string[]) => parts.length === 1 ? parts[0] : parts.slice(0, -1).join(", ") + (language === "nl" ? " en " : " and ") + parts.at(-1);
  if (language === "nl") {
    const middle = breaks.length
      ? list(breaks.map((tier, index) => index === 0
        ? `Vanaf ${tier.months} maanden krijg je ${tier.discount}% korting`
        : `vanaf ${tier.months} maanden ${tier.discount}%`)) + ". De korting geldt voor de hele huurperiode."
      : "De maandprijs blijft hetzelfde voor de hele huurperiode.";
    return `Kies Huren en stel het aantal maanden in. ${middle} Geef je gewenste startdatum door, dan spreken we samen af wanneer we het werk bezorgen en ophalen.`;
  }
  const middle = breaks.length
    ? `We take ${list(breaks.map((tier, index) => index === 0
      ? `${tier.discount}% off for ${tier.months} months or more`
      : `${tier.discount}% from ${tier.months} months`))}. The discount applies to every month.`
    : "The monthly price stays the same for the whole rental.";
  return `Choose Rent and select the number of months. ${middle} Send us your preferred start date and we’ll arrange delivery and return with you.`;
}

export function todayInAmsterdam() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());
}

export function validStartDate(date: unknown) {
  return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    date >= todayInAmsterdam() && Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date;
}
