"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, LoaderCircle } from "lucide-react";
import { useLanguage } from "./language";
import type { Painting } from "@/lib/collection";
import { rentalQuote } from "@/lib/rental";
import { useSiteData } from "./catalogue";
import { validPhone } from "@/lib/contact";
import { StartDateField } from "./start-date";
import { RentalSummary } from "./rental";
import { Dialog } from "./dialog";
import { Artwork } from "./artwork";
import { Star } from "./marks";

export type EnquirySelection =
  | { work?: Painting; choice?: undefined; months?: undefined }
  | { work: Painting; choice: "buy"; months?: undefined }
  | { work: Painting; choice: "rent"; months: number };

export function Enquiry({ close, work, choice, months }: EnquirySelection & { close: () => void }) {
  const { t, language, priceOf } = useLanguage();
  const { tiers, pricing } = useSiteData();
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const quote = choice === "rent" ? rentalQuote(work.rent, months, tiers, pricing) : undefined;
  const heading = choice === "rent" ? t.rentForm : choice === "buy" ? t.buyForm :
    work?.status === "rented" ? t.rentedForm : work?.status === "sold" ? t.soldForm : t.contact;
  const placeholder = choice === "rent" ? t.dates : work?.status === "rented" ? t.availabilityMessage :
    work?.status === "sold" ? t.similarMessage : t.ask;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state !== "idle") return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    setState("sending");
    try {
      const result = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, language, slug: work?.slug, status: work?.status, choice, months }),
      });
      if (!result.ok) {
        setError(result.status === 409 ? t.changed : result.status === 400 ? t.invalid : t.failed);
        setState("idle");
      } else {
        setState("sent");
      }
    } catch {
      setError(t.offline);
      setState("idle");
    }
  }

  return (
    <Dialog label={heading} onClose={close} className="enquiry">
      <div className="dialog-body">
        {state === "sent" ? (
          <div className="sent" role="status">
            <h2 className="display">{t.thanks} <Star /></h2>
            <p>{work ? t.received + " " + work.title + "." : t.receivedGeneral} {t.reply}</p>
            <button type="button" className="pill solid" onClick={close}>{t.done}</button>
          </div>
        ) : (
          <>
            <h2 className="display">{heading}</h2>
            {work && (
              <div className="summary">
                <Artwork alt="" photo={work.photos[0]} preview />
                <div><strong>{work.title}</strong><p>{work.artist}</p></div>
                {choice === "buy" && <strong>{priceOf(work.buy)}</strong>}
                {!choice && <strong>{t[work.status]}</strong>}
              </div>
            )}
            {quote && <RentalSummary quote={quote} />}
            <form onSubmit={submit}>
              <div className="contact-fields">
                <label className={quote ? undefined : "full-name"}>{t.name}<input name="name" autoComplete="name" required maxLength={100} pattern=".*\S.*" /></label>
                <label>{t.email}<input name="email" type="email" autoComplete="email" required maxLength={254} pattern=".+@.+\..+" /></label>
                <label>{t.phone} <span>({t.optional})</span>
                  <input name="phone" type="tel" autoComplete="tel" maxLength={40}
                    onChange={({ currentTarget }) => currentTarget.setCustomValidity(validPhone(currentTarget.value) ? "" : t.invalidPhone)} />
                </label>
                {quote && <StartDateField />}
              </div>
              <label>{t.message}{work && <span> ({t.optional})</span>}
                <textarea name="message" rows={quote ? 2 : 4} maxLength={2000} required={!work}
                  placeholder={placeholder} />
              </label>
              {error && <p role="alert">{error}</p>}
              <button className="pill solid" disabled={state === "sending"}>
                {state === "sending" ? <>{t.sending} <LoaderCircle className="spin" size={18} /></> :
                  <>{work ? t.sendEnquiry : t.sendMessage} <ArrowUpRight size={19} /></>}
              </button>
              {choice && <p className="fine-print">{t.note}</p>}
            </form>
          </>
        )}
      </div>
    </Dialog>
  );
}
