"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight, Expand, ZoomIn, ZoomOut } from "lucide-react";
import { useLanguage } from "./language";
import type { Painting } from "@/lib/collection";
import type { Photo } from "@/lib/photography";
import { Artwork } from "./artwork";
import { Dialog } from "./dialog";

export function Gallery({ work }: { work: Painting }) {
  const { t, language } = useLanguage();
  const photos = work.photos;
  const total = photos.length;
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [zoom, setZoom] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const thumbnails = useRef<HTMLDivElement>(null);
  const active = Math.min(index, total - 1);
  const slide = photos[active];
  const info = language === "nl" ? work.nl : work;

  function label(photo: Photo, i: number) {
    switch (photo.kind) {
      case "cover": return t.views[0];
      case "detail": return t.views[1];
      case "texture": return t.views[2];
      case "canvas": return t.views[3];
      default: return t.photo + " " + (i + 1);
    }
  }

  function step(direction: number) {
    setZoom(false);
    setIndex(i => (i + direction + total) % total);
  }

  // Follow swipes and arrow keys within the filmstrip without scrolling the page.
  useEffect(() => {
    const strip = thumbnails.current;
    if (!strip || strip.scrollWidth <= strip.clientWidth) return;
    const selected = strip.children[active].getBoundingClientRect();
    const bounds = strip.getBoundingClientRect();
    if (selected.left < bounds.left + 4) strip.scrollLeft += selected.left - bounds.left - 4;
    if (selected.right > bounds.right - 4) strip.scrollLeft += selected.right - bounds.right + 4;
  }, [active]);

  useEffect(() => {
    if (total < 2) return;
    function key(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]:not(.lightbox)") ||
          (e.target as HTMLElement)?.closest("input,textarea,select") || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [total]);

  function positionZoom(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * 100;
    const y = (event.clientY - rect.top) / rect.height * 100;
    event.currentTarget.parentElement?.style.setProperty("--zoom-at", x + "% " + y + "%");
  }

  function stage(full: boolean) {
    const zoomed = full && zoom;
    return (
      <div className={zoomed ? "stage zoomed" : "stage"}
        onTouchStart={e => {
          start.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
          swiped.current = false;
        }}
        onTouchEnd={e => {
          if (!start.current || total < 2) return;
          const x = e.changedTouches[0].clientX - start.current.x;
          const y = e.changedTouches[0].clientY - start.current.y;
          if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) {
            swiped.current = true;
            step(x < 0 ? 1 : -1);
          }
          start.current = null;
        }}>
        <div className="view-window">
          <Artwork key={active} photo={slide} alt={slide.kind === "detail" ? [t.views[1], work.title, info.frame.material, info.frame.finish].filter(Boolean).join(", ") : info.alt} priority />
        </div>
        <button type="button" className="expand" aria-label={full ? zoomed ? t.zoomOut : t.zoomIn : t.expand}
          onClick={event => {
            if (swiped.current && event.detail) return;
            if (!full) return setExpanded(true);
            if (event.detail) positionZoom(event);
            else event.currentTarget.parentElement?.style.removeProperty("--zoom-at");
            setZoom(!zoom);
          }}
          onMouseMove={event => { if (zoomed) positionZoom(event); }}
          onPointerDown={() => { swiped.current = false; }}>
          <span className="circle">{full ? zoomed ? <ZoomOut size={18} /> : <ZoomIn size={18} /> : <Expand size={18} />}</span>
        </button>
        {total > 1 && <>
          <button type="button" className="circle previous" aria-label={t.prev} onClick={() => step(-1)}><ChevronLeft size={21} /></button>
          <button type="button" className="circle next" aria-label={t.next} onClick={() => step(1)}><ChevronRight size={21} /></button>
        </>}
      </div>
    );
  }

  return (
    <>
      <section className="gallery" aria-label={t.gallery}>
        {stage(false)}
        {total > 1 && <div className="viewer-bar">
          <div className="thumbnails" ref={thumbnails}>
            {photos.map((photo, i) => (
              <div className="photo-thumb" key={i}>
                <button type="button" aria-label={label(photo,i)} title={label(photo,i)} aria-pressed={i === active} onClick={() => setIndex(i)}>
                  <Artwork photo={photo} alt="" preview />
                  <span className="thumb-label">{label(photo,i)}</span>
                </button>
              </div>
            ))}
          </div>
          <div className="view-name" aria-live="polite">
            <strong>{label(slide,active)}</strong><span>{active + 1} / {total}</span>
          </div>
        </div>}
      </section>
      {expanded && <Dialog label={work.title} className="lightbox" onClose={() => { setExpanded(false); setZoom(false); }}>
        {stage(true)}
        <div className="image-label" aria-live="polite">{label(slide,active)}{total > 1 && " · " + (active + 1) + " / " + total}</div>
      </Dialog>}
    </>
  );
}
