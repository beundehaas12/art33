"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { copy, languageCookie, money, type Language } from "@/lib/i18n";

const Locale = createContext<{ language: Language; select: (lang: Language) => void } | null>(null);

export function LanguageProvider({ initial, children }: { initial: Language; children: ReactNode }) {
  const [language, setLanguage] = useState(initial);
  const router = useRouter();

  function select(lang: Language) {
    if (language === lang) return;
    document.cookie = `${languageCookie}=${lang}; Max-Age=31536000; Path=/; SameSite=Lax`;
    document.documentElement.lang = lang;
    setLanguage(lang);
    router.refresh();
  }
  return <Locale.Provider value={{ language, select }}>{children}</Locale.Provider>;
}

export function useLanguage() {
  const context = useContext(Locale);
  if (!context) throw new Error("Missing language provider");
  const { language } = context;
  return { ...context, t: copy[language], priceOf: (value: number) => money(value, language) };
}

export function LanguageSwitch() {
  const { language, select } = useLanguage();
  return (
    <div className="languages" role="group" aria-label={language === "nl" ? "Taal" : "Language"}>
      <button lang="nl" aria-label="Nederlands" title="Nederlands" aria-pressed={language === "nl"} onClick={() => select("nl")}>NL</button>
      <span aria-hidden="true">/</span>
      <button lang="en" aria-label="English" title="English" aria-pressed={language === "en"} onClick={() => select("en")}>EN</button>
    </div>
  );
}
