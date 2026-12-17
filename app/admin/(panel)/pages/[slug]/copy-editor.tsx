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
      <p>Saving updates the site immediately.{fields.some(field => field.key === "story") ? " Leave a blank line between paragraphs." : ""}{slug === "emails" ? " Words in braces, such as {name} and {work}, are filled in for each request. The greeting keeps its line break. The confirmation follows the visitor’s language. The gallery notice uses the English column." : ""}</p>
      <div className="copy-grid">
        <div className="copy-row head" aria-hidden="true">
          <span>Field</span><span>Nederlands</span><span>English</span>
        </div>
        {fields.map(field => field.image ? (
          <div className="copy-row image" key={field.key}>
            <span className="label">{field.label}</span>
            <label>
              <span>{field.label}</span>
              <img src={field.en} alt="" />
              <input type="hidden" name={"image:" + field.key} value={field.en} />
              <input type="file" name={"file:" + field.key} accept="image/jpeg,image/png,image/webp" />
            </label>
          </div>
        ) : (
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
