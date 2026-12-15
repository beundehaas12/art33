import "@fontsource-variable/newsreader";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/outfit";
import "@fontsource/dela-gothic-one/latin-400.css";
import "./site.css";
import "./catalogue.css";
import "./work.css";
import "./dialogs.css";
import "./designs.css";
import "./atelier.css";
import "./nocturne.css";
import "./pop.css";
import { cookies } from "next/headers";
import { designCookie, resolveDesign } from "@/lib/design";
import { getSiteData } from "@/lib/catalogue";
import { CatalogueProvider } from "../components/catalogue";
import { Frame } from "../components/frame";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const data = await getSiteData();
  const design = resolveDesign((await cookies()).get(designCookie)?.value);
  const year = new Intl.DateTimeFormat("nl-NL", { year: "numeric", timeZone: "Europe/Amsterdam" }).format(new Date());
  return (
    <CatalogueProvider value={data}>
      <Frame year={year} initialDesign={design}>{children}</Frame>
    </CatalogueProvider>
  );
}
