import { getCopy } from "@/lib/content";
import { createSessionClient } from "@/lib/supabase";
import { requireOwner, signOut } from "../actions";
import { AdminHeader } from "./header";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireOwner();
  const session = await createSessionClient();
  const brand = (await getCopy()).en;
  const [counted, latest] = await Promise.all([
    session.from("enquiries").select("id", { count: "exact", head: true }).eq("inbox_status", "new"),
    session.from("enquiries").select("id").eq("inbox_status", "new").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  return (
    <>
      <AdminHeader signOut={signOut} newEnquiries={counted.count ?? 0} latestEnquiryId={latest.data?.id ?? null} logo={brand.brandLogo} mark={brand.wordmark} />
      <div className="column admin" lang="en">{children}</div>
    </>
  );
}
