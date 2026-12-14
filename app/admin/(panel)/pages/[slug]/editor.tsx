"use client";

import { useActionState } from "react";
import { SaveBar } from "../../actions-bar";
import { saveDocument } from "../../../actions";

export function DocumentEditor({ slug, nl, en, published }: {
  slug: string;
  nl: { title: string; body: string };
  en: { title: string; body: string };
  published: boolean;
}) {
  const [state, action, pending] = useActionState(saveDocument, null);
  return (
    <form className="document-form" action={action}>
      <input type="hidden" name="slug" value={slug} />
      <div className="pair">
        <label>Title, Nederlands<input lang="nl" name="title_nl" defaultValue={nl.title} required /></label>
        <label>Title, English<input lang="en" name="title_en" defaultValue={en.title} required /></label>
        <label>Text, Nederlands<textarea lang="nl" name="body_nl" rows={18} defaultValue={nl.body} required /></label>
        <label>Text, English<textarea lang="en" name="body_en" rows={18} defaultValue={en.body} required /></label>
      </div>
      <SaveBar pending={pending} error={state?.error}>
        <label className="check"><input type="checkbox" name="published" defaultChecked={published} /> Published</label>
      </SaveBar>
    </form>
  );
}
