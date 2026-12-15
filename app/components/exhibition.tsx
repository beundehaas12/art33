import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Painting } from "@/lib/collection";
import { useLanguage } from "./language";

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
