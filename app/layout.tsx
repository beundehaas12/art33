import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource/anton/latin-400.css";
import "./globals.css";
import { getCopy } from "@/lib/content";
import { getLanguage } from "@/lib/language-server";
import { LanguageProvider } from "./components/language";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const language = await getLanguage();
  const t = (await getCopy())[language];
  return {
    title: { default: t.copyrightHolder + " — " + t.title, template: "%s — " + t.copyrightHolder },
    description: t.meta,
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const language = await getLanguage();
  const texts = await getCopy();
  return (
    <html lang={language}>
      <body>
        <LanguageProvider initial={language} texts={texts}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
