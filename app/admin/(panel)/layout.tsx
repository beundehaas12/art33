import { getCopy } from "@/lib/content";
import { createSessionClient } from "@/lib/supabase";
import { requireOwner, setSiteClosed, signOut } from "../actions";
import { AdminHeader } from "./header";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireOwner();
  const session = await createSessionClient();
  const brand = (await getCopy()).en;
  const [counted, latest, gate] = await Promise.all([
    session.from("enquiries").select("id", { count: "exact", head: true }).eq("inbox_status", "new"),
    session.from("enquiries").select("id").eq("inbox_status", "new").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    session.from("site_gate").select("closed").eq("id", 1).maybeSingle(),
  ]);
  return (
    <>
      <AdminHeader signOut={signOut} setSiteClosed={setSiteClosed} closed={gate.error || !gate.data || gate.data.closed} newEnquiries={counted.count ?? 0} latestEnquiryId={latest.data?.id ?? null} logo={brand.brandLogo} mark={brand.wordmark} />
      <div className="column admin" lang="en">{children}</div>
    </>
  );
}
