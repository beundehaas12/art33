import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { dimensions, type Painting } from "@/lib/collection";
import { Artwork } from "./artwork";
import { useLanguage } from "./language";

function plateNumber(n: number) {
  return String(n).padStart(2, "0");
}

export function CoverArt({ work, query }: { work: Painting; query: string }) {
  const { language } = useLanguage();
  const photo = work.photos.find(photo => photo.kind === "canvas") ?? work.photos[0];
  return (
    <Link className="cover-art" href={`/work/${work.slug}${query}`}>
      <img src={photo.image} alt={language === "nl" ? work.nl.alt : work.alt} fetchPriority="high" />
      <span className="cover-credit">
        <strong>{work.title}</strong>
        <span>{work.artist}</span>
        <ArrowUpRight size={18} />
      </span>
    </Link>
  );
}

export function AtelierTitle({ works, query }: { works: Painting[]; query: string }) {
  const { t } = useLanguage();
  const [first, ...rest] = t.title.trim().split(/\s+/);
  const plates = works.length > 1 ? [works[Math.floor((works.length - 1) / 2)], works[works.length - 1]] : [];

  return (
    <>
      {plates.map((work, index) => (
        <Link key={work.slug} href={`/work/${work.slug}${query}`} className={index ? "plate right" : "plate left"}
          aria-label={work.title + ", " + work.artist}>
          <div className="stamp">
            <img src={work.photos[0].preview} alt="" />
            <span>{work.artist}<i>{work.year}</i></span>
          </div>
          <svg aria-hidden="true" viewBox="0 0 120 48" fill="none" stroke="currentColor" strokeWidth="1.4">
            {[0, 9, 18, 27].map(y => <path key={y} transform={`translate(0 ${y})`} d="M1 14Q16 1 31 10T61 10T91 10T119 7" />)}
          </svg>
        </Link>
      ))}
      <h1 className={t.title.length > 15 ? "display long-title" : "display"}>
        {rest.length > 0 && first + " "}<em>{rest.length ? rest.join(" ") : first}</em>
      </h1>
    </>
  );
}

export function Spotlight({ works, query }: { works: Painting[]; query: string }) {
  const { t, language } = useLanguage();
  const [index, setIndex] = useState(0);
  const available = works.filter(work => work.status === "available");
  if (!available.length) return null;
  const current = index % available.length;
  const work = available[current];
  const photo = work.photos[0];
  const href = `/work/${work.slug}${query}`;

  return (
    <section className="spotlight" aria-label={t.spotlight}>
      <div className="projection" key={work.slug} aria-hidden="true">
        <img src={photo.preview} alt="" />
      </div>
      <div className="spot-copy">
        <p className="spot-kicker">{t.spotlight}</p>
        <div aria-live="polite" aria-atomic="true">
          <h2>{work.title}</h2>
          <p>{work.artist} <span className="dot" /> {work.year}</p>
        </div>
        <Link href={href} className="pill solid">
          {t.viewArtwork} <ArrowUpRight size={19} />
        </Link>
      </div>
      <Link href={href} className="spot-picture" tabIndex={-1} aria-label={work.title}>
        <Artwork key={work.slug} photo={photo} alt={language === "nl" ? work.nl.alt : work.alt} priority />
        <span>{dimensions(work)}</span>
      </Link>
      {available.length > 1 && <div className="spot-controls">
        <button type="button" aria-label={t.prevWork} onClick={() => setIndex(current + available.length - 1)}><ArrowLeft size={20} /></button>
        <button type="button" aria-label={t.nextWork} onClick={() => setIndex(current + 1)}><ArrowRight size={20} /></button>
        <span>{plateNumber(current + 1)}</span>
        <div className="spot-track"><div style={{ width: (current + 1) / available.length * 100 + "%" }} /></div>
        {plateNumber(available.length)}
      </div>}
    </section>
  );
}
