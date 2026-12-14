import { notFound } from "next/navigation";
import { copyPage, defaultValue, type CopyField } from "@/lib/copy";
import { isDocumentSlug } from "@/lib/site";
import { createSessionClient } from "@/lib/supabase";
import { CopyEditor } from "./copy-editor";
import { DocumentEditor } from "./editor";
import { FaqEditor } from "./faq-editor";

function missingTables(title: string) {
  return (
    <main>
      <h1 className="display">{title}</h1>
      <p className="error">Run supabase/migrations/0004_site_copy.sql in the Supabase SQL editor. Until then the site keeps its original text.</p>
    </main>
  );
}

function filled(fields: CopyField[], rows: { key: string; locale: string; value: string }[]) {
  return fields.map((field) => ({
    ...field,
    nl: rows.find((row) => row.key === field.key && row.locale === "nl")?.value || defaultValue("nl", field.key),
    en: rows.find((row) => row.key === field.key && row.locale === "en")?.value || defaultValue("en", field.key),
  }));
}

export default async function PageEditor({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = copyPage(slug);
  const session = await createSessionClient();
  if (page?.kind === "faq") {
    const [guide, questions] = await Promise.all([
      session.from("site_copy").select("locale, value").eq("key", "guide"),
      session.from("faq").select("question_nl, answer_nl, question_en, answer_en").order("sort"),
    ]);
    if (guide.error || questions.error) return missingTables(page.label);
    const guideNl = guide.data?.find((row) => row.locale === "nl")?.value || defaultValue("nl", "guide");
    const guideEn = guide.data?.find((row) => row.locale === "en")?.value || defaultValue("en", "guide");
    return (
      <main>
        <h1 className="display">{page.label}</h1>
        <FaqEditor guideNl={guideNl} guideEn={guideEn} items={questions.data ?? []} />
      </main>
    );
  }
  if (page) {
    const { data, error } = await session.from("site_copy").select("key, locale, value").in("key", page.fields.map((field) => field.key));
    if (error) return missingTables(page.label);
    return (
      <main>
        <h1 className="display">{page.label}</h1>
        <CopyEditor slug={page.slug} fields={filled(page.fields, data ?? [])} />
      </main>
    );
  }
  if (!isDocumentSlug(slug)) notFound();
  const { data } = await session.from("documents").select("locale, title, body, published").eq("slug", slug);
  const nl = data?.find((row) => row.locale === "nl");
  const en = data?.find((row) => row.locale === "en");
  if (!nl || !en) notFound();
  return (
    <main>
      <h1 className="display">{en.title}</h1>
      <DocumentEditor slug={slug} nl={nl} en={en} published={nl.published && en.published} />
    </main>
  );
}
