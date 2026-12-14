"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowDownUp, ArrowUpRight, Check, ChevronDown, List, X } from "lucide-react";
import { useLanguage } from "./language";
import { works, dimensions, statuses, type Painting } from "@/lib/collection";
import { Availability } from "./availability";
import { useGallery } from "./shell";
import { Artwork } from "./artwork";
import { Brush, Star } from "./marks";

function useFilters() {
  const { t, priceOf: euro } = useLanguage();
  const sizes = [
    { id: "small", label: t.sizes[0], detail: t.under80, test: (n: number) => n <= 80 },
    { id: "medium", label: t.sizes[1], detail: "81–100 cm", test: (n: number) => n > 80 && n <= 100 },
    { id: "large", label: t.sizes[2], detail: t.over100, test: (n: number) => n > 100 },
  ];
  const prices = (["buy", "rent"] as const).flatMap((mode) => {
    const [low, high] = mode === "buy" ? [1000, 1500] : [50, 70];
    const suffix = mode === "rent" ? " / " + t.month : "";
    return [
      { id: mode + "-low", label: t.under + " " + euro(low) + suffix, test: (w: Painting) => w[mode] < low },
      { id: mode + "-mid", label: euro(low) + " – " + euro(high) + suffix, test: (w: Painting) => w[mode] >= low && w[mode] <= high },
      { id: mode + "-high", label: t.over + " " + euro(high) + suffix, test: (w: Painting) => w[mode] > high },
    ];
  });
  const sorts = [
    { id: "", label: t.newest, order: () => 0 },
    { id: "asc", label: t.ascending, order: (a: Painting, b: Painting) => a.buy - b.buy },
    { id: "desc", label: t.descending, order: (a: Painting, b: Painting) => b.buy - a.buy },
    { id: "name", label: t.artistSort, order: (a: Painting, b: Painting) => a.artist.localeCompare(b.artist) },
  ];
  return { sizes, prices, sorts };
}

type MenuOption = { id: string; label: string; detail?: string };

function ResponsiveLabel({ wide, short }: { wide: string; short: string }) {
  return <><span className="wide">{wide}</span><span className="short">{short}</span></>;
}

function Dropdown({ field, options, selected, onChange, count }: {
  field: "artist" | "size" | "price" | "sort" | "availability";
  options: MenuOption[]; selected?: string; onChange: (value: string) => void; count?: number;
}) {
  const { t } = useLanguage();
  const title = t[field];
  const short = field === "artist" ? t.shortArtist : field === "size" ? t.shortSize : title;
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const sorting = field === "sort";
  const availability = field === "availability";

  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!container.current?.contains(e.target as Node)) setOpen(false);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  function choose(id: string) {
    onChange(id);
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div ref={container} className={`dropdown filter-${field}`}>
      <button
        ref={trigger}
        type="button" className={sorting ? "sort" : availability ? "pill all solid" : `pill filter ${selected ? "selected" : ""}`}
        aria-expanded={open} aria-label={availability ? title + ", " + (selected || t.allWorks) : selected ? title + ", " + selected : title}
        onClick={() => setOpen(!open)}
      >
        {sorting && <ArrowDownUp className="mobile-sort" size={18} />}
        {availability ? <>
          <ResponsiveLabel wide={selected || t.allWorks} short={selected ? "Status" : t.shortAll} />
          <span className="count">({count})</span>
        </> : sorting ? <span>{selected}</span> : <ResponsiveLabel wide={title} short={short} />}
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
  const { t, priceOf } = useLanguage();
  return (
    <article className="work-card">
      <Link href={`/work/${work.slug}${query}`}>
        <Artwork work={work} preview priority={priority} />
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
  const { sizes, prices, sorts } = useFilters();
  const { open } = useGallery();
  const search = useSearchParams();
  const availability = statuses.map((id) => ({
    id, label: t[id], detail: String(works.filter((work) => work.status === id).length),
  }));
  const status = availability.find((entry) => entry.id === search.get("status"));
  const artists = [...new Set(works.map((work) => work.artist))].sort().map((label) => ({ id: label, label }));
  const artist = artists.find((entry) => entry.id === search.get("artist"))?.label;
  const size = sizes.find((entry) => entry.id === search.get("size"));
  const price = prices.find((entry) => entry.id === search.get("price"));
  const sorting = sorts.find((entry) => entry.id === search.get("sort")) || sorts[0];
  const list = search.get("view") === "list";
  const active = { status: status?.label, artist, size: size?.label, price: price?.label };
  const filtered = status || artist || price || size;

  const result = works.filter((work) =>
    (!status || work.status === status.id) &&
    (!artist || work.artist === artist) &&
    (!size || size.test(Math.max(work.width, work.height))) &&
    (!price || (work.status === "available" && price.test(work)))
  ).sort(sorting.order);

  function change(params: Record<string, string>) {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(params)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    window.history.replaceState(null, "", window.location.pathname + (next.size ? "?" + next : ""));
  }
  const reset = () => change({ status: "", artist: "", price: "", size: "" });
  const query = search.size ? "?" + search : "";

  return (
    <main className="wrap collection">
      <div className="intro">
        <h1 className="display">{t.title}<Star /></h1>
        <p>{t.intro}<br />{t.framed}<br /><span>{t.buyRent}<Brush /></span>.</p>
      </div>
      {works.length > 0 && (
        <>
          <div className="toolbar">
            <div className="filters">
              <Dropdown field="availability" options={availability} selected={status?.label}
                count={result.length} onChange={(v) => change({ status: v, ...(v && v !== "available" && { price: "" }) })} />
              <Dropdown field="artist" options={artists} selected={artist} onChange={(v) => change({ artist: v })} />
              <Dropdown field="size" options={sizes} selected={size?.label} onChange={(v) => change({ size: v })} />
              <Dropdown field="price" options={prices} selected={price?.label}
                onChange={(v) => change({ price: v, ...(v && status && { status: "available" }) })} />
            </div>
            <div className="view-options">
              <Dropdown field="sort" options={sorts} selected={sorting.label} onChange={(v) => change({ sort: v })} />
              <div className="layouts">
                <button aria-pressed={!list} aria-label={t.grid} onClick={() => change({ view: "" })}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path d="M1 1h7.8v7.8H1zM11.2 1H19v7.8h-7.8zM1 11.2h7.8V19H1zM11.2 11.2H19V19h-7.8z" />
                  </svg>
                </button>
                <button aria-pressed={list} aria-label={t.list} onClick={() => change({ view: "list" })}><List size={23} strokeWidth={2} /></button>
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
      {result.length > 0 && (
        <section className="craft">
          <img src="/images/framing.webp" alt={t.workshop} width="1536" height="1024" loading="lazy" />
          <div>
            <h2 className="display">{t.craftTitle}<Star /></h2>
            <p>{t.originals}</p>
            <p>{t.customFrame}</p>
            <button type="button" onClick={() => open("about")}>
              <span>{t.framing}<Brush /></span><ArrowUpRight size={20} />
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
