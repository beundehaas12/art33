import type { Frame, Photo } from "./photography";

type Sample = { title: string; artist: string; nl: Frame; en: Frame };
function sample(title: string, artist: string, nl: [string, string], en: [string, string]): Sample {
  const frame = ([material, finish]: string[]) => ({ material, finish });
  return { title, artist, nl: frame(nl), en: frame(en) };
}

// These are temporary illustrations for the original fictional collection only.
// Uploading photography or adding frame details retires the example.
const samples: Record<string, Sample> = {
  bodega: sample("Side by Side", "Cora Neves",
    ["Eikenhout", "Honingkleurig, met een rode binnenrand"],
    ["Oak", "Honey oak with a red inner edge"]),
  king: sample("Concrete King", "Kofi Mensah",
    ["Essenhout", "Zwart met een gouden binnenrand"],
    ["Ash", "Black with a gold inner edge"]),
  static: sample("Pink Noise", "Léa Moreau",
    ["Gelakt hout", "Krijtwit met een roze accent"],
    ["Lacquered wood", "Chalk white with a pink accent"]),
  "after-hours": sample("After Hours", "Riko Sato",
    ["Aluminium", "Geborsteld zilver"],
    ["Aluminium", "Brushed silver"]),
  stray: sample("Stray Cat", "Mateo Cruz",
    ["Hout", "Gepatineerd goud"],
    ["Wood", "Antique gold"]),
  crossing: sample("Last Crossing", "Haru Ito",
    ["Walnoothout", "Donker met een messing accent"],
    ["Walnut", "Dark walnut with a brass accent"]),
  "night-bus": sample("Night Bus", "Jules Beck",
    ["Esdoorn", "Licht met een lila accent"],
    ["Maple", "Pale maple with a lilac accent"]),
  "love-louder": sample("Love Louder", "Léa Moreau",
    ["Gelakt hout", "Vermiljoenrood"],
    ["Lacquered wood", "Vermilion red"]),
  mischief: sample("Full Bloom", "Mika Ono",
    ["Gelakt hout", "Bosgroen met een gele binnenrand"],
    ["Lacquered wood", "Forest green with a yellow inner edge"]),
};

export function sampleFor(slug: string, title: string, artist: string, paths: string[], frame: Frame, detail: string) {
  const item = samples[slug];
  if (!item || item.title !== title || item.artist !== artist || paths.length !== 1 ||
      !/^[a-f0-9-]+\/canvas\.webp$/.test(paths[0]) || detail || Object.values(frame).some(Boolean)) return;
  return item;
}

// Insets in the nine demo photographs only. Keep the surrounding page grey
// without changing the colours of the painting, the wood or any user upload.
const borders: Record<string, string> = {
  king: "8.42% 10.83% 12.26% 10.69%",
  static: "6.03% 14.11% 7.72% 14.11%",
  "after-hours": "10.19% 11.55% 12.4% 11.7%",
  stray: "7.13% 16.65% 10.49% 16.34%",
  bodega: "6.33% 15% 7.45% 14.88%",
  crossing: "15.81% 8.6% 15.98% 8.69%",
  "night-bus": "9.04% 11.67% 13.18% 11.67%",
  "love-louder": "10.65% 12.04% 12.2% 11.93%",
  mischief: "7.45% 17.12% 12.8% 16.85%",
};

export function samplePhotos(slug: string, canvas: Photo): Photo[] {
  const product = (name: string) => ({
    image: "/images/frame-" + name + ".webp", preview: "/images/frame-" + name + "-preview.webp",
  });
  const framed: Photo = {
    ...canvas, kind: "cover",
    sampleFrame: {
      asset: slug === "static" ? "white" : slug,
      outer: borders[slug],
      opening: slug === "static" ? "11.98% 19.9% 13.55% 19.9%" : undefined,
    },
  };
  return [
    framed,
    slug === "static" ? { ...product("static"), kind: "detail" } : { ...framed, kind: "detail", sampleCrop: "corner" },
    { ...canvas, kind: "texture", sampleCrop: "texture" },
    { ...canvas, kind: "canvas" },
  ];
}
