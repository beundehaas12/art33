export const designs = ["original", "atelier", "nocturne", "pop"] as const;
export type Design = typeof designs[number];

export const designCookie = "art33-design";
export function resolveDesign(value?: string): Design {
  return designs.find(design => design === value) ?? "original";
}
