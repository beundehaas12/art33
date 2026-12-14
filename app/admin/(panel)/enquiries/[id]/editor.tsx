"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SaveBar, DeleteButton } from "../../actions-bar";
import { deleteEnquiry, saveEnquiry } from "../../../actions";

export function EnquiryEditor({ enquiry }: {
  enquiry: {
    id: string;
    createdLabel: string;
    name: string;
    email: string;
    phone: string | null;
    message: string;
    locale: string;
    summary: string | null;
    price: string | null;
    inboxStatus: string;
    ownerNote: string;
  };
}) {
  const [state, action, pending] = useActionState(saveEnquiry, null);
  return (
    <main>
      <Link href="/admin/enquiries" className="back"><ArrowLeft size={17} /> Enquiries</Link>
      <h1 className="display">{enquiry.name}</h1>
      <div className="settings enquiry-details">
      <section className="stack">
        <p>{enquiry.createdLabel} · {enquiry.locale === "nl" ? "Dutch" : "English"}</p>
        <p><a href={`mailto:${enquiry.email}`}>{enquiry.email}</a>{enquiry.phone && <><br /><a href={"tel:" + enquiry.phone}>{enquiry.phone}</a></>}</p>
        {enquiry.summary && <p>{enquiry.summary}</p>}
        {enquiry.price && <p>{enquiry.price}</p>}
        {enquiry.message && <p className="visitor-message">{enquiry.message}</p>}
      </section>
      <div>
      <form action={action}>
        <input type="hidden" name="id" value={enquiry.id} />
        <label>Status
          <select name="inbox_status" defaultValue={enquiry.inboxStatus}>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="closed">Closed</option>
          </select>
        </label>
        <label>Private note<textarea rows={5} name="owner_note" defaultValue={enquiry.ownerNote} /></label>
        <SaveBar pending={pending} error={state?.error} />
      </form>
      <form action={deleteEnquiry}>
        <input type="hidden" name="id" value={enquiry.id} />
        <DeleteButton subject="enquiry" action={deleteEnquiry} />
      </form>
      </div>
      </div>
    </main>
  );
}
