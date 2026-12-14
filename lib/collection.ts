import type { Frame, Photo } from "./photography";

export type Choice = "buy" | "rent";
export const statuses = ["available", "rented", "sold"] as const;
export type Status = typeof statuses[number];

export type WorkText = {
  origin: string;
  medium: string;
  alt: string;
  description: string;
  frame: Frame;
};

export interface Painting extends WorkText {
  status: Status;
  slug: string;
  title: string;
  artist: string;
  year: number;
  width: number;
  height: number;
  buy: number;
  rent: number;
  photos: Photo[];
  sample?: boolean;
  nl: WorkText;
}

export function dimensions(work: Painting) {
  return `${work.width} × ${work.height} cm`;
}
