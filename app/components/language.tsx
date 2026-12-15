"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { copy, languageCookie, money, type Language } from "@/lib/i18n";
import type { Copy } from "@/lib/copy";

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
  return (
    <div className="languages" role="group" aria-label={t.languageLabel}>
      <button lang="nl" aria-label={t.dutchName} title={t.dutchName} aria-pressed={language === "nl"} onClick={() => select("nl")}>{t.dutchShort}</button>
      <span aria-hidden="true">/</span>
      <button lang="en" aria-label={t.englishName} title={t.englishName} aria-pressed={language === "en"} onClick={() => select("en")}>{t.englishShort}</button>
    </div>
  );
}
