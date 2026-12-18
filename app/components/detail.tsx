"use client";

import Link from "next/link";
import { useCatalogue } from "./use-catalogue";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, ArrowRight, CircleHelp } from "lucide-react";
import { useLanguage } from "./language";
import { dimensions, type Painting, type Choice } from "@/lib/collection";
import { Gallery } from "./gallery";
import { useGallery } from "./frame";
import { Availability } from "./availability";
import { RentalPicker } from "./rental";
import { rentalQuote, validDuration } from "@/lib/rental";
import { useSiteData } from "./catalogue";
import { Star } from "./marks";

export function Detail({ work }: { work: Painting }) {
  const { t, language, priceOf } = useLanguage();
  const { tiers, pricing } = useSiteData();
  const text = language === "nl" ? work.nl : work;
  const country = text.origin.slice(text.origin.lastIndexOf(",") + 1).trim();
  const { open } = useGallery();
  const { query, result, search } = useCatalogue();
  const position = result.findIndex(item => item.slug === work.slug);
  const neighbor = (offset: number) => "/work/" + result[(position + offset + result.length) % result.length].slug + query;
  const [choice, setChoice] = useState<Choice>(search.get("choice") === "rent" ||
    (!search.has("choice") && search.get("price")?.startsWith("rent")) ? "rent" : "buy");
  const duration = Number(search.get("months"));
  const [months, setMonths] = useState(validDuration(duration) ? duration : 1);
  const checkout = new URLSearchParams(search);
  checkout.set("choice", choice);
  if (choice === "rent") checkout.set("months", String(months));
  else checkout.delete("months");
  const quote = rentalQuote(work.rent, months, tiers, pricing);
  const available = work.status === "available";

  return (
    <main className="column work-page">
      <div className="work-nav">
        <Link href={"/" + query} className="back"><ArrowLeft size={18} /> {t.back}</Link>
        {position >= 0 && result.length > 1 && <div>
          <Link aria-label={t.prevWork} title={t.prevWork} href={neighbor(-1)}><ArrowLeft size={18} /></Link>
          <span>{position + 1} / {result.length}</span>
          <Link aria-label={t.nextWork} title={t.nextWork} href={neighbor(1)}><ArrowRight size={18} /></Link>
        </div>}
      </div>
      <div className="work-layout">
        <Gallery work={work} />
        <article className="work-info">
          <header className="work-heading">
            <p className="work-kicker"><Star />{t.handPainted}</p>
            <h1 className="display">{work.title}</h1>
            <p className="artist"><strong>{work.artist}</strong> <span>{text.origin}</span></p>
          </header>
          <p className="work-story">{text.description}</p>
          <section className="work-offer">
            <div className="offer-heading">
              <h2>
                {available ? t.choose : t.availability}
                <Availability status={work.status} />
              </h2>
              <button type="button" className="help" aria-label={t.guide} onClick={() => open("guide")}>
                <CircleHelp size={16} aria-hidden="true" /> <span>{t.guide}</span>
              </button>
            </div>
            {available ? (
              <>
                <fieldset>
                  <legend className="sr-only">{t.choose}</legend>
                  {(["buy", "rent"] as const).map((value) => (
                    <label key={value} className="choice">
                      <input type="radio" name="choice" value={value} checked={value === choice} onChange={() => setChoice(value)} />
                      <span>{t[value]}</span>
                      <strong>{priceOf(value === "rent" && choice === "rent" ? quote.monthlyEUR : work[value])}
                        {value === "rent" && <small> / {t.month}</small>}
                      </strong>
                    </label>
                  ))}
                </fieldset>
                {choice === "rent" && <RentalPicker quote={quote} onChange={setMonths} />}
                <Link className="pill solid enquire" href={`/checkout/${work.slug}?${checkout}`}>
                  {choice === "rent" ? t.rentButton : t.buyButton} <ArrowRight size={21} />
                </Link>
              </>
            ) : (
              <>
                <p>{work.status === "sold" ? t.soldNote : t.rentedNote}</p>
                <button className="pill solid enquire" onClick={() => open({ work })}>
                  {work.status === "sold" ? t.soldButton : t.rentedButton} <ArrowUpRight size={21} />
                </button>
              </>
            )}
          </section>
          <section className="work-facts">
            <h2>{t.workDetails}</h2>
            <dl>
              <div><dt>{t.painter}</dt><dd>{work.artist}</dd></div>
              {country && <div><dt>{t.countryOfOrigin}</dt><dd>{country}</dd></div>}
              <div><dt>{t.size}</dt><dd>{dimensions(work)}</dd></div>
              <div><dt>{t.medium}</dt><dd>{text.medium}</dd></div>
              <div><dt>{t.year}</dt><dd>{work.year}</dd></div>
              {text.frame.material && <div><dt>{t.frame}</dt><dd>{text.frame.material}</dd></div>}
              {text.frame.finish && <div><dt>{t.frameFinish}</dt><dd>{text.frame.finish}</dd></div>}
            </dl>
            <button type="button" className="work-frame" onClick={() => open("about")}>
              <svg width="26" height="30" viewBox="0 0 26 30" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M1 1h24v28H1zM5 5h16v20H5zM1 1l4 4m16 0 4-4M1 29l4-4m16 0 4 4" />
              </svg>
              <strong>{t.frameText}</strong>
              <span className="sr-only">{t.framing}</span>
              <ArrowUpRight size={19} aria-hidden="true" />
            </button>
          </section>
        </article>
      </div>
    </main>
  );
}
