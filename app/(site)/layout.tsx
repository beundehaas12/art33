import "./catalogue.css";
import { getSiteData } from "@/lib/catalogue";
import { CatalogueProvider } from "../components/catalogue";
import { Shell } from "../components/shell";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const data = await getSiteData();
  return (
    <CatalogueProvider value={data}>
      <Shell legal={data.legal}>{children}</Shell>
    </CatalogueProvider>
  );
}
