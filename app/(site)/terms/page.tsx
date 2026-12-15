import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDocument } from "@/lib/catalogue";
import { getLanguage } from "@/lib/language-server";
import { Markdown } from "@/lib/markdown";

export async function generateMetadata(): Promise<Metadata> {
  const language = await getLanguage();
  const document = await getDocument("terms", language);
  return { title: document?.title ?? "Terms" };
}

export default async function TermsPage() {
  const language = await getLanguage();
  const document = await getDocument("terms", language);
  if (!document) notFound();
  return (
    <main className="column legal-page">
      <h1 className="display">{document.title}</h1>
      <Markdown source={document.body} />
    </main>
  );
}
