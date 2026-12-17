"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { type RentalQuote, validDuration } from "@/lib/rental";
import { useLanguage } from "./language";
import { useSiteData } from "./catalogue";

export function RentalSummary({ quote }: { quote: RentalQuote }) {
  const { t, priceOf } = useLanguage();
  const { monthlyEUR, savingsEUR, totalEUR, months, discountPercent } = quote;
  return (
    <div className="rental-summary" aria-live="polite" aria-atomic="true">
      <div>
        <span>{months} {months === 1 ? t.month : t.months} × {priceOf(monthlyEUR)}</span>
        {savingsEUR > 0 && <span className="savings">{t.youSave} {priceOf(savingsEUR)} ({discountPercent}%)</span>}
      </div>
      <div>
        <span>{t.rentalTotal}</span>
        <strong>{priceOf(totalEUR)}</strong>
      </div>
    </div>
  );
}

export function RentalPicker({ quote, onChange, showSummary = true }: { quote: RentalQuote; onChange: (months: number) => void; showSummary?: boolean }) {
  const { t } = useLanguage();
  const tiers = [...useSiteData().tiers].sort((a, b) => a.months - b.months);
  const { months } = quote;
  const [editing, setEditing] = useState<string | null>(null);
  const preset = tiers.some((tier) => tier.months === months);
  return (
    <div className="rental-picker">
      <div className="rental-heading">
        <h2>{t.duration}</h2>
        {editing === null ? (
          <button type="button" className="other-duration" onClick={() => setEditing(String(months))}>
            {preset ? t.otherDuration : <>{months} {t.months} <Pencil size={14} /></>}
          </button>
        ) : (
          <label className="month-picker">
            <input autoFocus aria-label={t.monthCount} type="number" inputMode="numeric" min={1} max={999}
              value={editing}
              onFocus={(event) => event.target.select()}
              onChange={(event) => {
                const { value, valueAsNumber } = event.target;
                if (!/^\d{0,3}$/.test(value)) return;
                setEditing(value);
                if (validDuration(valueAsNumber)) onChange(valueAsNumber);
              }}
              onBlur={() => setEditing(null)}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } }}
            />
            {months === 1 ? t.month : t.months}
          </label>
        )}
      </div>
      <div className="rental-tiers" role="group" aria-label={t.tiers}>
        {tiers.map((tier) => (
          <button type="button" key={tier.months}
            aria-pressed={tier.months === months} onClick={() => onChange(tier.months)}>
            <span className="long-duration">{tier.months} {tier.months === 1 ? t.month : t.months}</span>
            <span className="short-duration">{tier.months} {t.monthShort}</span>
            <strong>{tier.discount ? "−" + tier.discount + "%" : t.standard}</strong>
          </button>
        ))}
      </div>
      {showSummary && <RentalSummary quote={quote} />}
    </div>
  );
}
