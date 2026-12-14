import { createSessionClient } from "@/lib/supabase";
import { Directory } from "../directory";

const when = new Intl.DateTimeFormat("nl-NL", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Amsterdam" });

export default async function EnquiriesPage() {
  const session = await createSessionClient();
  const { data, error } = await session.from("enquiries")
    .select("id, created_at, name, email, choice, work_title, inbox_status")
    .order("created_at", { ascending: false });
  if (error) return <p className="error" role="alert">Couldn’t load enquiries. Refresh to try again.</p>;
  return <Directory section="Enquiries" entries={(data ?? []).map(row => ({
    href: `/admin/enquiries/${row.id}`,
    title: row.name,
    subtitle: row.email,
    info: [row.work_title ?? "General", row.choice].filter(Boolean).join(" · "),
    status: row.inbox_status,
    detail: when.format(new Date(row.created_at)),
  }))} />;
}
