"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, ArrowUpRight, Menu, Minus, Plus } from "lucide-react";
import { LanguageSwitch, useLanguage } from "./language";
import { useSiteData } from "./catalogue";
import { Brush, Star } from "./marks";
import { Dialog } from "./dialog";
import { Enquiry, type EnquirySelection } from "./enquiry";

type Panel = "about" | "guide" | "menu" | EnquirySelection;
type Gallery = { open: (panel: Panel) => void };

const GalleryContext = createContext<Gallery | null>(null);
export function useGallery() {
  const state = useContext(GalleryContext);
  if (!state) throw new Error("Missing gallery context");
  return state;
}

function Brand({ onClick }: { onClick?: () => void }) {
  const { t } = useLanguage();
  return (
    <Link href="/" onClick={onClick} className="brand">
      <img src={t.brandLogo} alt={t.wordmark} width="550" height="220" />
    </Link>
  );
}

function Information({ about, close, email }: { about: boolean; close: () => void; email: string }) {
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
        {email && <a className="pill solid" href={`mailto:${email}`} onClick={close}>{t.contact} <ArrowUpRight size={18} /></a>}
      </div>
    </Dialog>
  );
}

export function Frame({ children, year, email }: { children: ReactNode; year: string; email: string }) {
  const { t, language } = useLanguage();
  const { legal } = useSiteData();
  const pathname = usePathname();
  const [panel, setPanel] = useState<Panel | null>(null);
  const footer = useRef<HTMLElement>(null);

  useEffect(() => { setPanel(null); }, [pathname]);

  useEffect(() => {
    const element = footer.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute("data-visible", entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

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
  const contact = email ? <a className="pill solid contact" href={`mailto:${email}`} onClick={close}>{t.contact} <ArrowUpRight size={18} /></a> : null;

  return (
    <GalleryContext.Provider value={{ open: setPanel }}>
      <div data-design="original">
        <header id="site-header" className="site-header">
          <div className="column bar">
            <Brand />
            <nav aria-label={t.main}>{navigation}</nav>
            <div className="header-actions">
              <LanguageSwitch />
              {contact}
              <button className="menu-button" aria-label={t.openMenu} onClick={() => setPanel("menu")}><Menu size={26} /></button>
            </div>
          </div>
        </header>
        {children}
        <footer ref={footer} id="site-footer" className="site-footer">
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
        {(panel === "guide" || panel === "about") && <Information about={panel === "about"} close={close} email={email} />}
        {panel && typeof panel === "object" && <Enquiry work={panel.work} close={close} />}
      </div>
    </GalleryContext.Provider>
  );
}
