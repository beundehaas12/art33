import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Painting } from "@/lib/collection";
import { useLanguage } from "./language";

function canvas(work: Painting) {
  return work.photos.find(photo => photo.kind === "canvas") ?? work.photos[0];
}

export function CoverArt({ works, query }: { works: Painting[]; query: string }) {
  const { language } = useLanguage();
  const listKey = works.map(work => work.slug).join("\0");
  const [index, setIndex] = useState(0);
  const [seen, setSeen] = useState(listKey);
  const [holding, setHolding] = useState(false);
  if (seen !== listKey) {
    setSeen(listKey);
    setIndex(0);
  }

  useEffect(() => {
    if (works.length < 2 || holding) return;
    const timer = window.setInterval(() => {
      setIndex(value => (value + 1) % works.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [holding, listKey, works.length]);

  const work = works[index] ?? works[0];
  const photo = canvas(work);

  return (
    <div className="cover-art"
      onPointerEnter={() => setHolding(true)}
      onPointerLeave={() => setHolding(false)}
      onFocus={() => setHolding(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setHolding(false); }}>
      <img src={photo.image} alt="" fetchPriority={index === 0 ? "high" : undefined} />
      <Link className="cover-link" href={`/work/${work.slug}${query}`}>
        <span className="cover-credit">
          <strong>{work.title}</strong>
          <span>{work.artist}</span>
          <ArrowUpRight size={18} />
        </span>
        <span className="sr-only">{language === "nl" ? work.nl.alt : work.alt}</span>
      </Link>
    </div>
  );
}
