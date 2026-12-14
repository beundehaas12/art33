import Link from "next/link";
import { getLanguage } from "@/lib/language-server";
import { copy } from "@/lib/i18n";

export default async function NotFound() {
  const language = await getLanguage();
  return (
    <main className="wrap empty">
      <h1 className="display">{language === "nl" ? "Pagina niet gevonden" : "Page not found"}</h1>
      <Link href="/" className="pill solid">{copy[language].explore}</Link>
    </main>
  );
}
