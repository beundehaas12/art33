import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { artworkUrl, createSessionClient, orderedImages, relatedName } from "@/lib/supabase";
import { readDescription } from "@/lib/photography";
import { sampleFor } from "@/lib/sample-photos";
import { WorkForm, type WorkDraft } from "../form";

type Copy = { locale: string; origin: string; medium: string; alt: string; description: string };

export default async function EditWorkPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const { error } = await searchParams;
  const session = await createSessionClient();
  const [{ data }, imagesResult] = await Promise.all([
    session.from("works")
      .select("id, slug, title, year, width_cm, height_cm, buy_cents, rent_monthly_cents, status, returns_on, published, updated_at, artists(name), work_copy(locale, origin, medium, alt, description)")
      .eq("id", id).maybeSingle(),
    session.from("work_images").select("id, sort, canvas_path, preview_path").eq("work_id", id).order("sort"),
  ]);
  if (!data) notFound();
  if (imagesResult.error) throw new Error("Could not load artwork photos.");
  const copies = (data.work_copy ?? []) as Copy[];
  function text(locale: string) {
    const row = copies.find(item => item.locale === locale);
    return {
      origin: row?.origin ?? "", medium: row?.medium ?? "", alt: row?.alt ?? "",
      ...readDescription(row?.description ?? ""),
    };
  }
  const en = text("en");
  const nl = text("nl");
  const images = orderedImages(imagesResult.data);
  const artist = relatedName(data.artists);
  const work: WorkDraft = {
    id: data.id, artist, title: data.title, slug: data.slug, year: data.year,
    width: data.width_cm, height: data.height_cm, buy: data.buy_cents / 100, rent: data.rent_monthly_cents / 100,
    status: data.status, returnsOn: data.returns_on ?? "", en, nl, published: data.published,
    photos: images.map(item => ({
      id: item.id!, image: artworkUrl(item.canvas_path), preview: artworkUrl(item.preview_path),
    })),
    detail: images.find(item => item.canvas_path === en.framePhoto)?.id ?? "",
    sample: !!sampleFor(data.slug, data.title, artist, images.map(item => item.canvas_path), en.frame, en.framePhoto),
  };
  return (
    <main className="work-page admin-work">
      <Link href="/admin" className="back"><ArrowLeft size={18} /> Works</Link>
      <h1 className="display">{work.title}</h1>
      <WorkForm key={data.updated_at} work={work} initialError={error} />
    </main>
  );
}
