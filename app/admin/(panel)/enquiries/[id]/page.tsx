import { redirect } from "next/navigation";

// Keep existing links to individual enquiries working inside the inbox.
export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/admin/enquiries?open=${encodeURIComponent(id)}#enquiry-${encodeURIComponent(id)}`);
}
