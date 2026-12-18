import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { getCopy } from "@/lib/content";
import { getLanguage } from "@/lib/language-server";
import { galleryAddress } from "@/lib/contact";
import { LanguageSwitch } from "../components/language";
import { Brush, Star } from "../components/marks";
import { Access } from "./access";
import "../(site)/site.css";
import "../(site)/dialogs.css";
import "./closed.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = (await getCopy())[await getLanguage()];
  return { robots: { index: false, follow: false }, title: t.openingTitle, description: t.openingIntro };
}

export default async function ClosedPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const t = (await getCopy())[await getLanguage()];
  const email = galleryAddress(process.env.GALLERY_EMAIL);
  const year = new Intl.DateTimeFormat("nl-NL", { year: "numeric", timeZone: "Europe/Amsterdam" }).format(new Date());
  const split = t.openingTitle.lastIndexOf(" ");

  return (
    <div className="opening column">
      <header>
        <img className="brand" src={t.brandLogo} alt={t.wordmark} width="550" height="220" />
        <div className="opening-actions">
          <LanguageSwitch />
          <Access key={error} failed={error === "1"} />
        </div>
      </header>
      <main>
        <div className="hanging-print" aria-hidden="true">
          <Star />
        </div>
        <h1 className="display">
          {t.openingTitle.slice(0, split + 1)}<span>{t.openingTitle.slice(split + 1)}<Brush /></span>
        </h1>
        <p>{t.openingIntro}</p>
      </main>
      <footer>
        <small>© {year} {t.copyrightHolder}</small>
        {email && <a href={`mailto:${email}`}>{t.contact} <ArrowUpRight size={17} /></a>}
      </footer>
    </div>
  );
}
