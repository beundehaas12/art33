import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDocument } from "@/lib/catalogue";
import { getLanguage } from "@/lib/language-server";
import { Markdown } from "@/lib/markdown";

export async function generateMetadata(): Promise<Metadata> {
  const language = await getLanguage();
  const document = await getDocument("privacy", language);
  return { title: document?.title ?? "Privacy" };
}

export default async function PrivacyPage() {
  const language = await getLanguage();
  const document = await getDocument("privacy", language);
  if (!document) notFound();
  return (
    <main className="column legal-page">
      <h1 className="display">{document.title}</h1>
      <Markdown source={document.body} />
    </main>
  );
}
