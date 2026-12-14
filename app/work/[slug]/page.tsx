import { notFound } from "next/navigation";
import { getWork } from "@/lib/collection";
import { getLanguage } from "@/lib/language-server";
import { Detail } from "@/app/components/detail";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const work = getWork((await params).slug);
  const nl = (await getLanguage()) === "nl";
  return work ? {
    title: work.title + (nl ? " van " : " by ") + work.artist,
    description: nl ? work.nl.description : work.description,
  } : {};
}

export default async function WorkPage({ params }: Props) {
  const work = getWork((await params).slug);
  if (!work) notFound();
  return <Detail key={work.slug} work={work} />;
}
