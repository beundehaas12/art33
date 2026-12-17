import "./site.css";
import "./catalogue.css";
import "./work.css";
import "./dialogs.css";
import { getSiteData } from "@/lib/catalogue";
import { galleryAddress } from "@/lib/contact";
import { CatalogueProvider } from "../components/catalogue";
import { Frame } from "../components/frame";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const data = await getSiteData();
  const year = new Intl.DateTimeFormat("nl-NL", { year: "numeric", timeZone: "Europe/Amsterdam" }).format(new Date());
  return (
    <CatalogueProvider value={data}>
      <Frame year={year} email={galleryAddress(process.env.GALLERY_EMAIL)}>{children}</Frame>
    </CatalogueProvider>
  );
}
