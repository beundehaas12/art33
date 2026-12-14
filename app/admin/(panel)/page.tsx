import { artworkUrl, createSessionClient, orderedImages, relatedName } from "@/lib/supabase";
import { Directory } from "./directory";

export default async function WorksPage() {
  const session = await createSessionClient();
  const { data, error } = await session.from("works")
    .select("id, title, slug, status, published, width_cm, height_cm, artists(name), work_images(*)")
    .order("sort_at", { ascending: false });
  if (error) return <p className="error" role="alert">Couldn’t load works. Refresh to try again.</p>;
  return <Directory section="Works" entries={(data ?? []).map(work => {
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
  })} />;
}
