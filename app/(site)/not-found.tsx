import Link from "next/link";
import { getCopy } from "@/lib/content";
import { getLanguage } from "@/lib/language-server";

export default async function NotFound() {
  const t = (await getCopy())[await getLanguage()];
  return (
    <main className="column empty">
      <h1 className="display">{t.missing}</h1>
      <Link href="/" className="pill solid">{t.explore}</Link>
    </main>
  );
}
