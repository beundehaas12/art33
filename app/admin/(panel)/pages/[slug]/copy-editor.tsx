"use client";

import { useActionState } from "react";
import { saveCopy } from "../../../actions";
import type { CopyField } from "@/lib/copy";
import { SaveBar } from "../../actions-bar";

export function CopyEditor({ slug, fields }: {
  slug: string;
  fields: (CopyField & { nl: string; en: string })[];
}) {
  const [state, action, pending] = useActionState(saveCopy, null);
  return (
    <form className="copy-form" action={action}>
      <input type="hidden" name="slug" value={slug} />
      <p>Saving updates the site immediately.{fields.some(field => field.key === "story") ? " Leave a blank line between paragraphs." : ""}</p>
      <div className="copy-grid">
        <div className="copy-row head" aria-hidden="true">
          <span>Field</span><span>Nederlands</span><span>English</span>
        </div>
        {fields.map(field => (
          <div className="copy-row" key={field.key}>
            <span className="label">{field.label}</span>
            {(["nl", "en"] as const).map(locale => {
              const props = { name: locale + ":" + field.key, defaultValue: field[locale], lang: locale, required: true };
              return (
                <label key={locale}>
                  <span><span className="sr-only">{field.label}, </span>{locale === "nl" ? "Nederlands" : "English"}</span>
                  {field.long ? <textarea {...props} rows={field.key === "story" ? 12 : 3} /> : <input {...props} />}
                </label>
              );
            })}
          </div>
        ))}
      </div>
      <SaveBar pending={pending} error={state?.error} />
    </form>
  );
}
