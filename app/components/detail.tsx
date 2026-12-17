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

export function Detail({ work }: { work: Painting }) {
  const { t, language, priceOf } = useLanguage();
  const { tiers, pricing } = useSiteData();
  const text = language === "nl" ? work.nl : work;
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
  const frame = [text.frame.material, text.frame.finish].filter(Boolean).join(" · ");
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
        <section className="work-info">
          <div className="availability"><Availability status={work.status} /></div>
          <h1 className="display">{work.title}</h1>
          <p className="artist">{work.artist} <span className="dot" /> <span>{text.origin}</span></p>
          <p className="work-spec">{dimensions(work)} <span className="dot" /> {text.medium}</p>
          <p className="framing-intro">{t.frameText}</p>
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
          <button className="help" onClick={() => open("guide")}><CircleHelp size={17} /> {t.guide}</button>
          <p className="description">{text.description}</p>
          <dl>
            <div><dt>{t.originality}</dt><dd>{t.handPainted}</dd></div>
            <div><dt>{t.year}</dt><dd>{work.year}</dd></div>
            {frame && <div><dt>{t.frame}</dt><dd>{frame}
              <button className="frame-link" onClick={() => open("about")}>{t.framing} <ArrowUpRight size={14} /></button>
            </dd></div>}
          </dl>
        </section>
      </div>
    </main>
  );
}
