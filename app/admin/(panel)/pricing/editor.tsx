"use client";

import { useActionState, useState } from "react";
import { Plus, X } from "lucide-react";
import { money } from "@/lib/i18n";
import { rentalQuote, validDuration, type RentalPricing } from "@/lib/rental";
import { savePricing } from "../../actions";
import { SaveBar } from "../actions-bar";

export function PricingEditor({ tiers, roundToCents, roundMode, roundApply }: {
  tiers: { min_months: number; discount_percent: number }[];
  roundToCents: number;
  roundMode: string;
  roundApply: string;
}) {
  const [rows, setRows] = useState(tiers.map(tier => ({ months: String(tier.min_months), discount: String(tier.discount_percent) })));
  const [pricing, setPricing] = useState({ roundToCents, roundMode, roundApply } as RentalPricing);
  const [rate, setRate] = useState("65");
  const [duration, setDuration] = useState("6");
  const [state, action, pending] = useActionState(savePricing, null);
  const breaks = rows.map(row => ({ months: Number(row.months), discount: Number(row.discount) }));
  const valid = breaks.some(row => row.months === 1) &&
    breaks.every((row, i) => validDuration(row.months) && rows[i].discount !== "" && Number.isInteger(row.discount) &&
      row.discount >= 0 && row.discount <= 100 && (i === 0 || row.months > breaks[i - 1].months));
  const preview = valid && validDuration(Number(duration)) && Number(rate) > 0 && Number(rate) <= 1000000
    ? rentalQuote(Number(rate), Number(duration), breaks, pricing) : null;

  function edit(index: number, patch: Partial<typeof rows[number]>) {
    setRows(rows.map((item, place) => place === index ? { ...item, ...patch } : item));
  }

  return (
    <div className="settings">
      <form action={action} onSubmit={event => { if (!valid) event.preventDefault(); }}>
        <h2>Discount tiers</h2>
        <p>Each discount applies to the whole rental period.</p>
        {rows.map((row, index) => (
          <div className="tier-row" key={index}>
            <label>From month<input name="min_months" type="number" min={1} max={999} required readOnly={index === 0}
              value={row.months} onChange={event => edit(index, { months: event.target.value })} /></label>
            <label>Discount (%)<input name="discount_percent" type="number" min={0} max={100} required
              value={row.discount} onChange={event => edit(index, { discount: event.target.value })} /></label>
            {index > 0 && <button className="remove-tier" type="button" aria-label={`Remove tier ${index + 1}`}
              onClick={() => setRows(rows.filter((_, place) => place !== index))}><X size={19} /></button>}
          </div>
        ))}
        {!valid && <p className="error" role="alert">Use increasing whole months starting at 1 and a discount from 0 to 100%.</p>}
        <button className="pill" type="button" disabled={!valid || breaks.at(-1)!.months >= 999}
          onClick={() => setRows([...rows, { months: String(breaks.at(-1)!.months + 1), discount: rows.at(-1)!.discount }])}>
          <Plus size={16} /> Add tier
        </button>
        <h2>Rounding</h2>
        <div className="pair">
          <label>Round to
            <select name="round_to_cents" value={pricing.roundToCents} onChange={event =>
              setPricing({ ...pricing, roundToCents: event.target.value === "100" ? 100 : 1 })}>
              <option value="1">Nearest cent</option><option value="100">Nearest euro</option>
            </select>
          </label>
          <label>Rounding rule
            <select name="round_mode" value={pricing.roundMode} onChange={event =>
              setPricing({ ...pricing, roundMode: event.target.value as RentalPricing["roundMode"] })}>
              <option value="half_up">Round halves up</option><option value="down">Round down</option><option value="up">Round up</option>
            </select>
          </label>
          <label className="span">Apply rounding
            <select name="round_apply" value={pricing.roundApply} onChange={event =>
              setPricing({ ...pricing, roundApply: event.target.value as RentalPricing["roundApply"] })}>
              <option value="per_month">Once per month, then multiply</option><option value="on_total">Once on the total</option>
            </select>
          </label>
        </div>
        <SaveBar pending={pending} error={state?.error} />
      </form>
      <aside className="price-preview">
        <h2>Price preview</h2>
        <p>Try a monthly price and duration before saving.</p>
        <div className="pair">
          <label>Monthly rent (€)<input type="number" min="1" max="1000000" value={rate} onChange={event => setRate(event.target.value)} /></label>
          <label>Months<input type="number" min="1" max="999" value={duration} onChange={event => setDuration(event.target.value)} /></label>
        </div>
        <div aria-live="polite">
          {preview ? <>
            <p>{preview.discountPercent}% discount · Save {money(preview.savingsEUR, "nl")}</p>
            <div className="preview-total">Total rent <strong>{money(preview.totalEUR, "nl")}</strong></div>
          </> : <p>Enter a valid price, duration and tiers to preview the total.</p>}
        </div>
      </aside>
    </div>
  );
}
