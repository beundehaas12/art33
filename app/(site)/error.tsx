"use client";

import { useLanguage } from "@/app/components/language";

export default function SiteError() {
  const { t } = useLanguage();
  return (
    <main className="column empty">
      <h1 className="display">{t.unavailable}</h1>
    </main>
  );
}
