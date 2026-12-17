"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Clock3, LoaderCircle, Pencil, Store, Truck } from "lucide-react";
import { addressLimits, addressLines, shippingCountry, type Address, type Delivery } from "@/lib/checkout";
import { dimensions, type Choice, type Painting } from "@/lib/collection";
import { validPhone } from "@/lib/contact";
import { rentalQuote, validStartDate } from "@/lib/rental";
import { useSiteData } from "./catalogue";
import { useLanguage } from "./language";
import { Artwork } from "./artwork";
import { RentalPicker } from "./rental";
import { StartDateField } from "./start-date";
import { Star } from "./marks";

const blankAddress: Address = { street: "", extra: "", postcode: "", city: "", country: shippingCountry };

function ShippingFields({ address, change }: { address: Address; change: (address: Address) => void }) {
  const { t, language } = useLanguage();
  const country = new Intl.DisplayNames(language, { type: "region" }).of(shippingCountry);
  const fields = [
    ["street", t.addressStreet, "address-line1"],
    ["extra", t.addressExtra, "address-line2"],
    ["postcode", t.addressPostcode, "postal-code"],
    ["city", t.addressCity, "address-level2"],
  ] as const;
  return (
    <fieldset className="checkout-fields">
      <legend>{t.shippingAddress}</legend>
      <label className="full">{t.addressCountry}
        <input name="country" autoComplete="shipping country" value={country} readOnly />
      </label>
      {fields.map(([key, label, autocomplete]) => (
        <label key={key} className={key === "street" || key === "extra" ? "full" : ""}>
          {label}{key === "extra" && <span> ({t.optional})</span>}
          <input name={key} autoComplete={"shipping " + autocomplete} value={address[key]}
            maxLength={addressLimits[key]} required={key !== "extra"} pattern={key !== "extra" ? ".*\\S.*" : undefined}
            onChange={event => change({ ...address, [key]: event.target.value })} />
        </label>
      ))}
    </fieldset>
  );
}

type Step = 0 | 1 | 2 | 3;
type Props = { work: Painting; choice: Choice; initialMonths: number };

export function Checkout({ work, choice, initialMonths }: Props) {
  const { t, language, priceOf } = useLanguage();
  const { tiers, pricing } = useSiteData();
  const router = useRouter();
  const search = useSearchParams();
  const [step, setStep] = useState<Step>(0);
  const [contact, setContact] = useState({ name: "", email: "", phone: "" });
  const [method, setMethod] = useState<Delivery["method"]>();
  const [address, setAddress] = useState(blankAddress);
  const [message, setMessage] = useState("");
  const [months, setMonths] = useState(initialMonths);
  const [startDate, setStartDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"invalid" | "changed" | "checkoutPriceChanged" | "failed" | "offline">();
  const heading = useRef<HTMLHeadingElement>(null);
  const quote = choice === "rent" ? rentalQuote(work.rent, months, tiers, pricing) : null;
  const subtotalCents = quote?.totalCents ?? work.buy * 100;
  const shipping = method === "shipping";
  const shippingNote = quote ? t.shippingRentHint : t.shippingHint;
  const backParams = new URLSearchParams(search);
  if (quote) backParams.set("months", String(months));
  const artworkHref = "/work/" + work.slug + "?" + backParams;
  const steps = [t.checkoutContact, t.checkoutDelivery, t.checkoutReview];
  const optional = <span> ({t.optional})</span>;
  const duration = months + " " + (months === 1 ? t.month : t.months);
  const done = step === 3;

  function go(next: Step) {
    setError(undefined);
    setStep(next);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || done) return;
    if (quote && startDate && !validStartDate(startDate)) {
      go(0);
      setError("invalid");
      return;
    }
    if (step === 0) {
      const fields = new FormData(event.currentTarget);
      const read = (key: string) => String(fields.get(key) ?? "").trim();
      setContact({ name: read("name"), email: read("email"), phone: read("phone") });
      go(1);
      return;
    }
    if (!method) return;
    if (step === 1) {
      go(2);
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...contact, language, message: message.trim(), choice, slug: work.slug, status: "available",
          ...(quote && { months, startDate }), subtotalCents,
          delivery: shipping ? { method, address: { ...address, country: shippingCountry } } : { method },
        }),
      });
      if (response.status === 409) {
        const conflict = await response.json();
        setError(conflict.error === "Price changed" ? "checkoutPriceChanged" : "changed");
      } else if (!response.ok) setError(response.status === 400 ? "invalid" : "failed");
      else go(3);
    } catch {
      setError("offline");
    } finally {
      setBusy(false);
    }
  }

  function edit(target: 0 | 1) {
    return <button type="button" disabled={busy} onClick={() => go(target)}>
      <Pencil size={14} />{t.checkoutEdit}<span className="sr-only"> {steps[target]}</span>
    </button>;
  }

  return (
    <main className="column checkout">
      {!done && <Link className="back" href={artworkHref}><ArrowLeft size={17} />{t.artworkBack}</Link>}
      <h1 className="display" ref={heading} tabIndex={-1}>
        {done ? t.checkoutThanks : quote ? t.rentForm : t.buyForm}<Star />
      </h1>
      <div className="checkout-layout">
        {!done && (
          <ol className="checkout-steps" aria-label={t.checkoutSteps}>
            {steps.map((label, index) => (
              <li key={index} aria-current={index === step ? "step" : undefined}>
                <button type="button" disabled={busy || index >= step} onClick={() => go(index as Step)}>
                  <span>{index < step ? <Check size={15} /> : index + 1}</span>{label}
                </button>
              </li>
            ))}
          </ol>
        )}
        <aside className="checkout-summary" aria-label={work.title}>
          <div className="checkout-work">
            <Artwork photo={work.photos[0]} alt={work.title} preview priority />
            <div>
              <h2>{work.title}</h2>
              <p>{work.artist}</p>
              <p>{dimensions(work)}</p>
              <small><Check size={15} />{t.frameText}</small>
            </div>
          </div>
          <dl aria-live="polite">
            {quote ? <>
              <div><dt>{duration} × {priceOf(work.rent)}</dt><dd>{priceOf(work.rent * months)}</dd></div>
              {quote.savingsCents > 0 && <div className="checkout-saving">
                <dt>{t.checkoutDiscount} ({quote.discountPercent}%)</dt><dd>−{priceOf(quote.savingsEUR)}</dd>
              </div>}
              <div><dt>{priceOf(quote.monthlyEUR)} / {t.month}</dt><dd>{priceOf(quote.totalEUR)}</dd></div>
            </> : <div><dt>{t.checkoutPrice}</dt><dd>{priceOf(work.buy)}</dd></div>}
            {method && <div><dt>{shipping ? t.shippingCost : t.pickup}</dt><dd>{shipping ? t.shippingQuote : t.free}</dd></div>}
            <div className="checkout-total"><dt>{method === "pickup" ? t.checkoutTotal : t.checkoutSubtotal}
              {shipping && <small>{t.checkoutExcluding}</small>}</dt><dd>{priceOf(subtotalCents / 100)}</dd></div>
          </dl>
          {!method && <p className="checkout-muted">{t.checkoutAddressHint}</p>}
        </aside>

        {done ? (
          <section className="checkout-success" role="status">
            <h2>{t.thanks}, {contact.name}.</h2>
            <p>{t.checkoutFollowup} <strong>{contact.email}</strong>.</p>
            <p>{shipping ? t.checkoutQuoteSent : t.pickupHint} {t.checkoutPayment}</p>
            <Link href="/" className="pill solid">{t.back}<ArrowRight size={18} /></Link>
          </section>
        ) : (
          <form onSubmit={submit} className="checkout-form" aria-busy={busy}>
            {step === 0 && <>
              <h2>{t.contactTitle}</h2>
              <p className="checkout-muted">{t.contactHint}</p>
              <div className="checkout-fields">
                <label className="full">{t.name}<input name="name" autoComplete="name" defaultValue={contact.name} required pattern=".*\S.*" maxLength={100} /></label>
                <label>{t.email}<input name="email" type="email" autoComplete="email" defaultValue={contact.email} required maxLength={254} pattern=".+@.+\..+" /></label>
                <label>{t.phone}{optional}
                  <input name="phone" type="tel" autoComplete="tel" defaultValue={contact.phone} maxLength={40}
                    onChange={e => e.currentTarget.setCustomValidity(validPhone(e.target.value) ? "" : t.invalidPhone)} />
                </label>
              </div>
              {quote && <div className="checkout-rental">
                <RentalPicker quote={quote} onChange={setMonths} showSummary={false} />
                <StartDateField value={startDate} onChange={setStartDate} />
              </div>}
            </>}

            {step === 1 && <>
              <fieldset className="delivery-options">
                <legend>{t.deliveryTitle}</legend>
                {(["pickup", "shipping"] as const).map(value => {
                  const pickup = value === "pickup";
                  const Icon = pickup ? Store : Truck;
                  return <label key={value}>
                    <input type="radio" name="delivery" checked={method === value} onChange={() => setMethod(value)} value={value} required />
                    <Icon size={22} />
                    <strong>{pickup ? t.pickup : t.shipping}</strong>
                    <b>{pickup ? t.free : t.shippingQuote}</b>
                    <span>{pickup ? t.pickupHint : shippingNote}</span>
                  </label>;
                })}
              </fieldset>
              {shipping && <ShippingFields address={address} change={setAddress} />}
              <label className="checkout-message">{t.message}{optional}
                <textarea rows={3} value={message} maxLength={2000}
                  onChange={e => setMessage(e.target.value)} placeholder={t.checkoutMessage} />
              </label>
            </>}

            {step === 2 && <div className="checkout-review">
              <h2>{t.reviewTitle}</h2>
              <section>
                <header><h3>{t.contactTitle}</h3>{edit(0)}</header>
                <p>{contact.name}<br />{contact.email}{contact.phone && <><br />{contact.phone}</>}</p>
                {quote && <p>{t.duration} · {duration}{startDate && <><br />{t.startDate} · {new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "UTC" }).format(new Date(startDate))}</>}</p>}
              </section>
              <section>
                <header><h3>{shipping ? t.shippingAddress : t.pickup}</h3>{edit(1)}</header>
                {shipping && <p>{addressLines(address, language)}</p>}
                <p>{shipping ? shippingNote : t.pickupHint}</p>
                {message.trim() && <p><strong>{t.message}</strong><br />{message.trim()}</p>}
              </section>
              <p className="checkout-response"><Clock3 size={19} />{t.checkoutEstimate}</p>
            </div>}

            {error && <p role="alert">{t[error]}</p>}
            <div className="checkout-actions">
              {step > 0 && <button type="button" className="back" disabled={busy} onClick={() => go(step === 1 ? 0 : 1)}>
                <ArrowLeft size={17} />{t.checkoutPrevious}
              </button>}
              {error === "changed" ? <Link className="pill solid" href={artworkHref}>{t.artworkBack}</Link> :
                error === "checkoutPriceChanged" ? <button className="pill solid" type="button" onClick={() => {
                  router.refresh();
                  go(0);
                }}>{t.checkoutRetry}</button> :
                <button className="pill solid" disabled={busy} type="submit">
                  {busy ? <>{t.sending}<LoaderCircle className="spin" size={18} /></> :
                    <>{step === 0 ? t.checkoutNext : step === 1 ? t.checkoutConfirm : t.sendEnquiry}<ArrowRight size={18} /></>}
                </button>}
            </div>
            {step === 2 && <p className="checkout-disclaimer">{t.note}</p>}
          </form>
        )}
      </div>
    </main>
  );
}
