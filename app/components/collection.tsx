"use client";

import { useState } from "react";
import { useDropdown } from "./use-dropdown";
import Link from "next/link";
import { useCatalogue } from "./use-catalogue";
import { ArrowDownUp, ArrowUpRight, Check, ChevronDown, List, SlidersHorizontal, X } from "lucide-react";
import { useLanguage } from "./language";
import { dimensions, type Painting } from "@/lib/collection";
import { useSiteData } from "./catalogue";
import { Availability } from "./availability";
import { useGallery } from "./frame";
import { Artwork } from "./artwork";
import { AtelierTitle, CoverArt, Spotlight } from "./exhibition";
import { PaintFlower } from "./paint-flower";

type MenuOption = { id: string; label: string; detail?: string };

function Dropdown({ field, options, selected, onChange, count }: {
  field: "artist" | "size" | "price" | "sort" | "availability";
  options: MenuOption[]; selected?: string; onChange: (value: string) => void; count?: number;
}) {
  const { t } = useLanguage();
  const title = t[field];
  const { open, toggle, dismiss, trigger, container } = useDropdown();
  const sorting = field === "sort";
  const availability = field === "availability";

  function choose(id: string) {
    onChange(id);
    dismiss();
  }

  return (
    <div ref={container} className={`dropdown filter-${field}`}>
      <button
        ref={trigger}
        type="button" className={sorting ? "sort" : availability ? "all" : `filter ${selected ? "selected" : ""}`}
        aria-expanded={open} aria-label={availability ? title + ", " + (selected || t.allWorks) : selected ? title + ", " + selected : title}
        onClick={toggle}
      >
        {sorting && <ArrowDownUp className="mobile-sort" size={18} />}
        {availability ? <>
          {selected || <><span className="wide">{t.allWorks}</span><span className="short">{t.shortAll}</span></>}
          <span className="count">{count}</span>
        </> : sorting ? <span>{selected}</span> : <><span className="wide">{title}</span><span className="short">{field === "artist" ? t.shortArtist : field === "size" ? t.shortSize : title}</span></>}
        <ChevronDown size={16} />
      </button>
      {open && (
        <div className="options">
          {!sorting && (
            <button type="button" onClick={() => choose("")}>{{ artist: t.allArtists, size: t.allSizes, price: t.allPrices, availability: t.allWorks }[field]} {!selected && <Check size={16} />}</button>
          )}
          {options.map(({ id, label, detail }, index) => (
            <div key={id}>
              {field === "price" && index % 3 === 0 && <div className="option-group">{index === 0 ? t.buy : t.rent}</div>}
              {field === "size" && !index && <div className="option-group">{t.longest}</div>}
              <button type="button" onClick={() => choose(id)} aria-pressed={selected === label}>
                <span className={availability ? "status-option " + id : undefined}>{label}{detail && <small>{detail}</small>}</span>
                {selected === label && <Check size={16} />}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Card({ work, query, priority }: { work: Painting; query: string; priority: boolean }) {
  const { t, priceOf, language } = useLanguage();
  return (
    <article className="work-card">
      <Link href={`/work/${work.slug}${query}`}>
        <div className="work-image">
          <Artwork photo={work.photos[0]} alt={language === "nl" ? work.nl.alt : work.alt} preview priority={priority} />
          <span className="work-arrow"><ArrowUpRight size={22} /></span>
        </div>
        <div className="caption">
          <div className="work-name">
            <Availability status={work.status} />
            <h2>{work.title}</h2>
            <p>{work.artist}<span className="dot" />{dimensions(work)}</p>
          </div>
          {work.status === "available" && <div className="work-price">
            <strong>{priceOf(work.buy)}</strong>
            <p>{t.or} {priceOf(work.rent)}{t.monthly}</p>
          </div>}
        </div>
      </Link>
    </article>
  );
}

export function Collection() {
  const { t } = useLanguage();
  const { works } = useSiteData();
  const { open, design } = useGallery();
  const { search, query, sizes, prices, sorts, availability, status, artists, artist,
    size, price, sorting, list, active, filtered, result } = useCatalogue();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const cover = result.find(work => work.status === "available") ?? result[0];

  function change(params: Record<string, string>) {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(params)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    window.history.replaceState(null, "", window.location.pathname + (next.size ? "?" + next : ""));
  }
  const reset = () => change({ status: "", artist: "", price: "", size: "" });

  return (
    <main className="collection">
      <div className="column collection-heading">
        {design === "nocturne" && !filtered && !list && <Spotlight works={result} query={query} />}
        <div className="intro">
          <div className="masthead">
            {design === "atelier" ? <AtelierTitle works={result} query={query} /> :
              <h1 className={t.title.length > 15 ? "display long-title" : "display"}>{t.title}</h1>}
          </div>
          {design === "pop" && <PaintFlower />}
          <div className="statement">
            <p>{t.intro} <span>{t.framed}</span></p>
            <button type="button" onClick={() => open("guide")}>
              <span>{t.buyRent}</span><ArrowUpRight size={18} />
            </button>
          </div>
          {design === "original" && cover && <CoverArt work={cover} query={query} />}
        </div>
      </div>
      <div className="column collection-body">
        {works.length > 0 && (
          <>
            <div className="toolbar">
              <Dropdown field="availability" options={availability} selected={status?.label}
                  count={result.length} onChange={(v) => change({ status: v, ...(v && v !== "available" && { price: "" }) })} />
              <button type="button" className="toggle-filters" aria-expanded={filtersOpen}
                aria-controls="filters" onClick={() => setFiltersOpen(!filtersOpen)}>
                <SlidersHorizontal size={17} />{t.filters}
              </button>
              <div className="filters" id="filters">
                <Dropdown field="artist" options={artists} selected={artist} onChange={(v) => change({ artist: v })} />
                <Dropdown field="size" options={sizes} selected={size?.label} onChange={(v) => change({ size: v })} />
                <Dropdown field="price" options={prices} selected={price?.label}
                  onChange={(v) => change({ price: v, ...(v && status && { status: "available" }) })} />
              </div>
              <div className="view-options">
                <Dropdown field="sort" options={sorts} selected={sorting.label} onChange={(v) => change({ sort: v })} />
                <div className="layouts">
                  <button aria-pressed={!list} aria-label={t.grid} title={t.grid} onClick={() => change({ view: "" })}>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path d="M1 1h7.8v7.8H1zM11.2 1H19v7.8h-7.8zM1 11.2h7.8V19H1zM11.2 11.2H19V19h-7.8z" />
                    </svg>
                  </button>
                  <button aria-pressed={list} aria-label={t.list} title={t.list} onClick={() => change({ view: "list" })}><List size={23} strokeWidth={2} /></button>
                </div>
              </div>
            </div>
            {filtered && (
              <div className={status && !artist && !size && !price ? "active-filters status-only" : "active-filters"}>
                {Object.entries(active).map(([field, value]) => value && (
                  <button key={field} onClick={() => change({ [field]: "" })}>{value} <X size={14} /></button>
                ))}
                <span role="status">{result.length} {result.length === 1 ? t.work : t.works}</span>
              </div>
            )}
          </>
        )}
        <div className={list ? "works rows" : "works grid"}>
          {result.map((work, i) => <Card key={work.slug} work={work} query={query} priority={i < 3} />)}
        </div>
        {!result.length && (
          <div className="empty">
            <h2>{t.none}</h2>
            <button className="pill solid" onClick={reset}>{t.clear}</button>
          </div>
        )}
      </div>
      {result.length > 0 && (
        <div className="column workshop-feature">
          <section className="craft">
            <img src={t.workshopPhoto} alt={t.workshop} width="1536" height="1024" loading="lazy" />
            <div>
              {design === "original" && <span className="craft-label">{t.craftLabel}</span>}
              <h2 className="display">{t.craftTitle}</h2>
              <p>{t.originals}</p>
              <p>{t.customFrame}</p>
              <button type="button" onClick={() => open("about")}>
                <span>{t.framing}</span><ArrowUpRight size={20} />
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
