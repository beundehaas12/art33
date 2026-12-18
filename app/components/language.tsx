"use client";

import { createContext, useContext, useId, useState, type ReactNode } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useRouter } from "next/navigation";
import { copy, languageCookie, money, type Language } from "@/lib/i18n";
import type { Copy } from "@/lib/copy";
import { Brush } from "./marks";
import { useDropdown } from "./use-dropdown";

const Locale = createContext<{ language: Language; select: (lang: Language) => void; texts: { en: Copy; nl: Copy } } | null>(null);

export function LanguageProvider({ initial, texts = copy, children }: { initial: Language; texts?: { en: Copy; nl: Copy }; children: ReactNode }) {
  const [language, setLanguage] = useState(initial);
  const router = useRouter();

  function select(lang: Language) {
    if (language === lang) return;
    document.cookie = `${languageCookie}=${lang}; Max-Age=31536000; Path=/; SameSite=Lax`;
    document.documentElement.lang = lang;
    setLanguage(lang);
    router.refresh();
  }
  return <Locale.Provider value={{ language, select, texts }}>{children}</Locale.Provider>;
}

export function useLanguage() {
  const context = useContext(Locale);
  if (!context) throw new Error("Missing language provider");
  const { language, texts } = context;
  return { language, select: context.select, t: texts[language], priceOf: (value: number) => money(value, language) };
}

export function LanguageSwitch() {
  const { language, select, t } = useLanguage();
  const { open, toggle, dismiss, trigger, container } = useDropdown();
  const id = useId();
  const languages = [
    { code: "nl", name: t.dutchName, short: t.dutchShort },
    { code: "en", name: t.englishName, short: t.englishShort },
  ] as const;
  const current = languages.find(item => item.code === language)!;

  return (
    <div className="languages" ref={container} onKeyDown={event => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      if (!open) toggle();
      const backwards = event.key === "ArrowUp";
      const index = languages.findIndex((_, i) => (event.target as HTMLElement).id === id + "-" + i);
      const next = index < 0 ? (backwards ? languages.length - 1 : 0)
        : (index + (backwards ? -1 : 1) + languages.length) % languages.length;
      requestAnimationFrame(() => document.getElementById(id + "-" + next)?.focus());
    }}>
      <button type="button" className="language-toggle" ref={trigger} onClick={toggle}
        aria-expanded={open} aria-controls={open ? id : undefined}
        aria-label={`${t.languageLabel}, ${current.name}`}>
        <Globe size={18} aria-hidden="true" />
        {current.short}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="language-options" id={id} role="group" aria-label={t.languageLabel}>
          {languages.map(({ code, name }, index) => (
            <button type="button" id={id + "-" + index} key={code} lang={code}
              aria-pressed={language === code} onClick={() => { select(code); dismiss(); }}>
              <span>{name}{language === code && <Brush />}</span>
              {language === code && <Check size={17} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
