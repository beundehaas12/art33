import { useLanguage } from "./language";
import type { CSSProperties } from "react";
import type { Painting } from "@/lib/collection";

export const views = ["Framed", "In a room", "Close-up", "Canvas"] as const;
export type View = typeof views[number];

type ArtworkProps = {
  work: Painting;
  view?: View;
  preview?: boolean;
  priority?: boolean;
};

export function Artwork({ work, view = "Framed", preview = false, priority = false }: ArtworkProps) {
  const { language } = useLanguage();
  const ratio = work.width / work.height;
  const wall = view === "Framed";
  const room = view === "In a room";
  // Keep the entire work in view, allowing a little extra height for portraits.
  const length = ratio < 1 ? 80 : ratio > 1 ? 82 : 74;
  const style = {
    "--wall": work.wall,
    "--art-width": room ? work.width / 3 + "%" : Math.min(ratio, 1) * length + "%",
    "--ratio": ratio,
    "--focus": work.focus.map((n) => n + "%").join(" "),
  } as CSSProperties;
  const source = `/images/${work.slug}${preview ? "-preview" : ""}.webp`;
  const category = wall ? "wall" : room ? "room" : view === "Canvas" ? "flat" : "closeup";
  return (
    <div style={style} className={`artwork ${category}`}>
      <div className="picture">
        <img
          src={source} alt={language === "nl" ? work.nl.alt : work.alt} width={work.width} height={work.height}
          loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}
          draggable={false}
        />
      </div>
    </div>
  );
}
