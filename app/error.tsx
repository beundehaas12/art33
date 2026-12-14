"use client";

import { useLanguage } from "./components/language";

export default function RootError() {
  const { t } = useLanguage();
  return (
    <main className="wrap empty">
      <h1 className="display">{t.unavailable}</h1>
    </main>
  );
}
