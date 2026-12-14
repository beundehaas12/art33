"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Expand, CircleHelp } from "lucide-react";
import { useLanguage } from "./language";
import { dimensions, type Painting, type Choice } from "@/lib/collection";
import { Artwork, views } from "./artwork";
import { useGallery } from "./shell";
import { Dialog } from "./dialog";
import { Availability } from "./availability";
import { RentalPicker } from "./rental";
import { rentalQuote } from "@/lib/rental";

function Gallery({ work }: { work: Painting }) {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  function step(direction: number) {
    setIndex((i) => (i + direction + views.length) % views.length);
  }

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]:not(.lightbox)") ||
          (e.target as HTMLElement)?.closest("input,textarea")) return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const stage = (
    <div className="stage"
      onTouchStart={(e) => {
        start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        swiped.current = false;
      }}
      onTouchEnd={(e) => {
        if (!start.current) return;
        const x = e.changedTouches[0].clientX - start.current.x;
        const y = e.changedTouches[0].clientY - start.current.y;
        if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) {
          swiped.current = true;
          step(x < 0 ? 1 : -1);
        }
        start.current = null;
      }}
    >
      <Artwork key={index} work={work} view={views[index]} priority />
      {!expanded && (
        <button type="button" className="expand" aria-label={t.expand}
          onClick={() => { if (!swiped.current) setExpanded(true); swiped.current = false; }}
          onPointerDown={() => { swiped.current = false; }}>
          <span className="circle"><Expand size={18} /></span>
        </button>
      )}
      <button className="circle previous" aria-label={t.prev} onClick={() => step(-1)}><ChevronLeft size={21} /></button>
      <button className="circle next" aria-label={t.next} onClick={() => step(1)}><ChevronRight size={21} /></button>
      <span className="sr-only" aria-live="polite">{t.views[index]}, {index + 1} {t.of} {views.length}</span>
    </div>
  );

  return (
    <section className="gallery" aria-label={t.gallery}>
      {stage}
      <div className="thumbnails">
        {views.map((view, i) => (
          <button type="button" aria-label={t.views[i]} aria-pressed={i === index} key={view} onClick={() => setIndex(i)}>
            <Artwork work={work} view={view} preview />
          </button>
        ))}
      </div>
      {expanded && (
        <Dialog label={work.title} className="lightbox" onClose={() => setExpanded(false)}>
          {stage}
          <div className="image-label">{t.views[index]} &nbsp; {index + 1} / {views.length}</div>
        </Dialog>
      )}
    </section>
  );
}

export function Detail({ work }: { work: Painting }) {
  const { t, language, priceOf } = useLanguage();
  const text = language === "nl" ? work.nl : work;
  const { open } = useGallery();
  const query = new URLSearchParams(useSearchParams());
  query.delete("from");
  const back = "/" + (query.size ? "?" + query : "");
  const [choice, setChoice] = useState<Choice>(query.get("price")?.startsWith("rent") ? "rent" : "buy");
  const [months, setMonths] = useState(1);
  const quote = rentalQuote(work.rent, months);
  const available = work.status === "available";

  return (
    <main className="wrap work-page">
      <Link href={back} className="back"><ArrowLeft size={18} /> {t.back}</Link>
      <div className="work-layout">
        <Gallery work={work} />
        <section className="work-info">
          <div className="availability"><Availability status={work.status} /></div>
          <h1 className="display">{work.title}</h1>
          <p className="artist">{work.artist} <span className="dot" /> <span>{text.origin}</span></p>
          <p className="description">{text.description}</p>
          <dl>
            <div><dt>{t.originality}</dt><dd>{t.handPainted}</dd></div>
            <div><dt>{t.year}</dt><dd>{work.year}</dd></div>
            <div><dt>{t.medium}</dt><dd>{text.medium}</dd></div>
            <div><dt>{t.size}</dt><dd>{dimensions(work)}</dd></div>
            <div><dt>{t.frame}</dt><dd>{t.frameText}
              <button className="frame-link" onClick={() => open("about")}>{t.framing} <ArrowUpRight size={14} /></button>
            </dd></div>
          </dl>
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
              <button className="pill solid enquire" onClick={() => open(choice === "rent" ? { work, choice, months } : { work, choice })}>
                {choice === "rent" ? t.rentButton : t.buyButton} <ArrowUpRight size={21} />
              </button>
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
        </section>
      </div>
    </main>
  );
}
