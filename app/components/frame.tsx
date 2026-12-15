"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, ArrowUpRight, Menu, Minus, Plus } from "lucide-react";
import { LanguageSwitch, useLanguage } from "./language";
import { useSiteData } from "./catalogue";
import { Brush, Star } from "./marks";
import { Dialog } from "./dialog";
import { Enquiry, type EnquirySelection } from "./enquiry";
import { designCookie, type Design } from "@/lib/design";
import { DesignSwitch } from "./design-switch";

type Panel = "about" | "guide" | "menu" | EnquirySelection;
type Gallery = { open: (panel: Panel) => void; design: Design };

const GalleryContext = createContext<Gallery | null>(null);
export function useGallery() {
  const state = useContext(GalleryContext);
  if (!state) throw new Error("Missing gallery context");
  return state;
}

function numberedMark(value: string) {
  const match = /^(.*?)(\d+)$/.exec(value);
  if (!match) return value;
  return <>{match[1]}<sup>{match[2]}</sup></>;
}

function Brand({ onClick }: { onClick?: () => void }) {
  const { design } = useGallery();
  const { t } = useLanguage();
  const pop = t.popMark.endsWith("!") ? t.popMark.slice(0, -1) : t.popMark;
  return (
    <Link href="/" onClick={onClick} className="brand">
      {design === "original" && <img src={t.brandLogo} alt={t.wordmark} width="550" height="220" />}
      {design === "atelier" && numberedMark(t.atelierMark)}
      {design === "nocturne" && <>
        <svg viewBox="0 0 42 38" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          {[0, 7, 14].map(x => <ellipse key={x} cx={14 + x} cy="19" rx="9" ry="18" transform={`rotate(35 ${14 + x} 19)`} />)}
        </svg>{t.nocturneMark}
      </>}
      {design === "pop" && <>{pop}{t.popMark.endsWith("!") && <span aria-hidden="true">!</span>}</>}
    </Link>
  );
}

function Information({ about, close }: { about: boolean; close: () => void }) {
  const { open } = useGallery();
  const { t } = useLanguage();
  return (
    <Dialog label={about ? t.aboutTitle : t.guide} onClose={close} className="info">
      {about && <img className="workshop" src={t.workshopPhoto} alt={t.workshop} />}
      <div className="dialog-body">
        <h2 className="display">{about ? t.aboutTitle : t.guide} <Star /></h2>
        {about ? (
          <div className="story">
            {t.story.map((text) => <p key={text}>{text}</p>)}
          </div>
        ) : (
          <div className="questions">
            {t.questions.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <Plus size={20} aria-hidden="true" />
                  <Minus size={20} aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        )}
        <button className="pill solid" onClick={() => open({})}>{t.contact} <ArrowUpRight size={18} /></button>
      </div>
    </Dialog>
  );
}

export function Frame({ children, year, initialDesign }: { children: ReactNode; year: string; initialDesign: Design }) {
  const { t, language } = useLanguage();
  const { legal } = useSiteData();
  const pathname = usePathname();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [design, setDesign] = useState(initialDesign);

  function chooseDesign(next: Design) {
    document.cookie = `${designCookie}=${next}; Max-Age=31536000; Path=/; SameSite=Lax`;
    setDesign(next);
  }

  useEffect(() => { setPanel(null); }, [pathname]);

  const close = () => setPanel(null);
  const navigation = (
    <>
      <Link href="/" className="nav-collection" onClick={close} aria-current={pathname === "/" ? "page" : undefined}>
        {t.collection}{(pathname === "/" || pathname.startsWith("/work/")) && <Brush />}
      </Link>
      <button onClick={() => setPanel("guide")}>{t.guide}</button>
      <button onClick={() => setPanel("about")}>{t.about}</button>
    </>
  );
  const contact = <button className="pill solid contact" onClick={() => setPanel({})}>{t.contact} <ArrowUpRight size={18} /></button>;

  return (
    <GalleryContext.Provider value={{ open: setPanel, design }}>
      <div data-design={design}>
        <header id="site-header" className="site-header">
          <div className="column bar">
            <Brand />
            <nav aria-label={t.main}>{navigation}</nav>
            <div className="header-actions">
              <DesignSwitch design={design} onSelect={chooseDesign} />
              <LanguageSwitch />
              {contact}
              <button className="menu-button" aria-label={t.openMenu} onClick={() => setPanel("menu")}><Menu size={26} /></button>
            </div>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="column bar">
            <Brand />
            <nav aria-label={t.footer}>{navigation}</nav>
            {contact}
          </div>
          <div className="column legal-links">
            <small>© {year} {t.copyrightHolder}</small>
            {legal.length > 0 && (
              <nav aria-label={t.legal}>
                {legal.map(page => (
                  <Link key={page.slug} href={"/" + page.slug} title={page[language]}>
                    <span className="wide">{page[language]}</span>
                    <span className="short">{t[page.slug]}</span>
                  </Link>
                ))}
              </nav>
            )}
            <a href="#site-header" className="to-top">{t.top} <ArrowUp size={16} /></a>
          </div>
        </footer>
        {panel === "menu" && (
          <Dialog label={t.main} className="mobile-menu" onClose={close}>
            <div className="dialog-body">
              <Brand onClick={close} />
              <nav aria-label={t.main}>{navigation}</nav>
              {contact}
            </div>
          </Dialog>
        )}
        {(panel === "guide" || panel === "about") && <Information about={panel === "about"} close={close} />}
        {panel && typeof panel === "object" && <Enquiry {...panel} close={close} />}
      </div>
    </GalleryContext.Provider>
  );
}
