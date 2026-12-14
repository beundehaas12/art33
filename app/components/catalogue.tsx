"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { SiteData } from "@/lib/site";

const CatalogueContext = createContext<SiteData | null>(null);

export function CatalogueProvider({ value, children }: { value: SiteData; children: ReactNode }) {
  return <CatalogueContext.Provider value={value}>{children}</CatalogueContext.Provider>;
}

export function useSiteData() {
  const value = useContext(CatalogueContext);
  if (!value) throw new Error("Missing catalogue");
  return value;
}
