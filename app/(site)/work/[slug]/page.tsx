import { notFound } from "next/navigation";
import { getWork } from "@/lib/catalogue";
import { getCopy } from "@/lib/content";
import { getLanguage } from "@/lib/language-server";
import { Detail } from "@/app/components/detail";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const work = await getWork((await params).slug);
  const language = await getLanguage();
  const t = (await getCopy())[language];
  return work ? {
    title: work.title + " " + t.by + " " + work.artist,
    description: language === "nl" ? work.nl.description : work.description,
  } : {};
}

export default async function WorkPage({ params }: Props) {
  const work = await getWork((await params).slug);
  if (!work) notFound();
  return <Detail key={work.slug} work={work} />;
}
