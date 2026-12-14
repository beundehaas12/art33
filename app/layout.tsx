import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource/anton/latin-400.css";
import "./globals.css";
import { getLanguage } from "@/lib/language-server";
import { copy } from "@/lib/i18n";
import { LanguageProvider } from "./components/language";
import { Shell } from "./components/shell";

export async function generateMetadata(): Promise<Metadata> {
  const language = await getLanguage();
  const t = copy[language];
  return {
    title: { default: "ART33 Gallery — " + t.title, template: "%s — ART33 Gallery" },
    description: t.meta,
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const language = await getLanguage();
  return (
    <html lang={language}>
      <body>
        <LanguageProvider initial={language}>
          <Shell>{children}</Shell>
        </LanguageProvider>
      </body>
    </html>
  );
}
