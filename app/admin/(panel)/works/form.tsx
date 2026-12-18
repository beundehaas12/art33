"use client";

import { useState, useTransition, type FormEvent } from "react";
import { DeleteButton, SaveBar } from "../actions-bar";
import { deleteWork, saveWork } from "../../actions";
import type { Status, WorkText } from "@/lib/collection";
import { emptyFrame } from "@/lib/photography";
import { collectPhotos, PhotoEditor, type EditorImage } from "./editor";

export type WorkDraft = {
  id: string;
  artist: string;
  title: string;
  slug: string;
  year: number;
  width: number;
  height: number;
  buy: number;
  rent: number;
  status: Status;
  returnsOn: string;
  en: WorkText;
  nl: WorkText;
  published: boolean;
  photos: EditorImage[];
  detail: string;
  sample: boolean;
};

const blank: WorkDraft = {
  id: "", artist: "", title: "", slug: "", year: new Date().getFullYear(),
  width: 0, height: 0, buy: 0, rent: 0, status: "available", returnsOn: "",
  published: false, photos: [], detail: "", sample: false,
  en: { origin: "", medium: "", alt: "", description: "", frame: emptyFrame },
  nl: { origin: "", medium: "", alt: "", description: "", frame: emptyFrame },
};

export function WorkForm({ work = blank, initialError = "" }: { work?: WorkDraft; initialError?: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(initialError);
  const [photos, setPhotos] = useState(work.photos);
  const [detail, setDetail] = useState(work.detail);
  const [rented, setRented] = useState(work.status === "rented");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      try {
        await collectPhotos(data, photos, work.photos, detail);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Could not prepare your photos.");
        return;
      }
      const result = await saveWork(data);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="work-layout">
      <PhotoEditor photos={photos} setPhotos={setPhotos} detail={detail} setDetail={setDetail} sample={work.sample} disabled={pending} />
      <div>
        <form className="work-form" method="post" onSubmit={submit}>
          {work.id && <input type="hidden" name="id" value={work.id} />}
          <h2>Artwork details</h2>
          <div className="pair">
            <label>Artist<input name="artist" defaultValue={work.artist} required /></label>
            <label>Title<input name="title" defaultValue={work.title} required /></label>
            <label>Page address
              <input name="slug" defaultValue={work.slug} required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" aria-describedby="page-address" />
              <span className="hint" id="page-address">Use lowercase words with hyphens, e.g. concrete-king.</span>
            </label>
            <label>Year<input name="year" type="number" min={1900} max={2100} defaultValue={work.year || ""} required /></label>
            <label>Width (cm)<input name="width" type="number" min={1} defaultValue={work.width || ""} required /></label>
            <label>Height (cm)<input name="height" type="number" min={1} defaultValue={work.height || ""} required /></label>
          </div>
          <h2>Pricing &amp; availability</h2>
          <div className="pair">
            <label>Buy price (EUR)<input name="buy" type="number" min={0} step={1} defaultValue={work.id ? work.buy : ""} required /></label>
            <label>Monthly rent (EUR)<input name="rent" type="number" min={0} step={1} defaultValue={work.id ? work.rent : ""} required /></label>
            <label>Status
              <select name="status" defaultValue={work.status} onChange={event => setRented(event.target.value === "rented")}>
                <option value="available">Available</option>
                <option value="rented">Rented</option>
                <option value="sold">Sold</option>
              </select>
            </label>
            <label>Return date<input name="returns_on" type="date" disabled={!rented} defaultValue={work.returnsOn} /></label>
          </div>
          {(["nl", "en"] as const).map(lang => (
            <fieldset key={lang} lang={lang}>
              <legend>{lang === "nl" ? "Nederlands" : "English"}</legend>
              <div className="pair">
                <label>{lang === "nl" ? "Herkomst (stad, land)" : "Origin (city, country)"}<input name={"origin_" + lang} defaultValue={work[lang].origin} required /></label>
                <label>{lang === "nl" ? "Techniek" : "Medium"}<input name={"medium_" + lang} defaultValue={work[lang].medium} required /></label>
                <label className="span">{lang === "nl" ? "Beschrijving" : "Description"}
                  <textarea name={"description_" + lang} rows={4} defaultValue={work[lang].description} required />
                </label>
                <label className="span">{lang === "nl" ? "Korte omschrijving van de foto" : "Photo alt text"}
                  <textarea name={"alt_" + lang} rows={2} defaultValue={work[lang].alt} required />
                </label>
                {work[lang].frame.story && <input type="hidden" name={"story_" + lang} value={work[lang].frame.story} />}
                <h3 className="span">{lang === "nl" ? "De lijst" : "The frame"}</h3>
                <label>{lang === "nl" ? "Materiaal" : "Material"}
                  <input name={"material_" + lang} defaultValue={work[lang].frame.material} placeholder={lang === "nl" ? "Bijv. massief eiken" : "e.g. solid oak"} maxLength={100} />
                </label>
                <label>{lang === "nl" ? "Afwerking" : "Finish"}
                  <input name={"finish_" + lang} defaultValue={work[lang].frame.finish} placeholder={lang === "nl" ? "Bijv. licht geolied" : "e.g. lightly oiled"} maxLength={140} />
                </label>
              </div>
            </fieldset>
          ))}
          <SaveBar pending={pending} error={error}>
            <label className="check"><input type="checkbox" name="published" defaultChecked={work.published} /> Published</label>
          </SaveBar>
        </form>
      {work.id && !pending && <form action={deleteWork}>
        <input type="hidden" name="id" value={work.id} />
        <DeleteButton action={deleteWork} subject="work" />
      </form>}
      </div>
    </div>
  );
}
