import { artworkUrl, createSessionClient, orderedImages, relatedName } from "@/lib/supabase";
import { Directory } from "./directory";

export default async function WorksPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error: notice } = await searchParams;
  const session = await createSessionClient();
  const { data, error } = await session.from("works")
    .select("id, title, slug, status, published, width_cm, height_cm, artists(name), work_images(*)")
    .order("sort_at", { ascending: false });
  if (error) return <p className="error" role="alert">Couldn’t load works. Refresh to try again.</p>;
  const entries = (data ?? []).map(work => {
    const photo = orderedImages(work.work_images)[0];
    return {
      href: `/admin/works/${work.id}`,
      title: work.title,
      subtitle: `${work.width_cm} × ${work.height_cm} cm`,
      photo: photo ? artworkUrl(photo.preview_path) : undefined,
      info: relatedName(work.artists) || "—",
      detail: work.published ? "Published" : "Draft",
      status: work.status,
    };
  });
  return (
    <>
      {notice === "gate" && <p className="error" role="alert">The site switch could not be saved. Run supabase/migrations/0008_site_gate.sql in the Supabase SQL editor.</p>}
      <Directory entries={entries} />
    </>
  );
}
