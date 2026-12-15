"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Frame, ImagePlus, Trash2 } from "lucide-react";
import { movePhoto, photoLimit } from "@/lib/photography";

export type EditorImage = { id: string; image: string; preview: string; file?: File };

// Keep phone batches inside Next's request limit. Leave small originals alone.
async function photoFile(item: EditorImage, allowance: number) {
  const file = item.file!;
  if (file.size <= allowance && !/heic|heif/i.test(file.type + file.name)) return file;
  const image = new Image();
  image.src = item.image;
  try {
    await image.decode();
  } catch {
    throw new Error("Cannot read " + file.name + ". Export it as a JPEG and try again.");
  }
  const canvas = document.createElement("canvas");
  for (const [edge, quality] of [[2400, .94], [2100, .89], [1800, .84], [1500, .78], [1250, .72]]) {
    const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d")!;
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= allowance) {
      canvas.width = canvas.height = 0;
      return new File([blob], file.name + ".jpg", { type: blob.type });
    }
  }
  throw new Error("Select fewer photos at once, then add the rest after saving.");
}

export async function collectPhotos(form: FormData, photos: EditorImage[], original: EditorImage[], detail: string) {
  const added = photos.filter(item => item.file);
  const limit = 10 * 1024 * 1024;
  const allFit = added.reduce((sum, item) => sum + item.file!.size, 0) <= limit;
  for (const item of added) {
    form.append("upload", item.id);
    form.append("image", await photoFile(item, allFit ? limit : Math.floor(limit / added.length)));
  }
  for (const item of photos) form.append("photo", item.id);
  for (const before of original) {
    if (!photos.some(item => item.id === before.id)) form.append("removed", before.id);
  }
  form.set("detail", detail);
}

type EditorProps = {
  photos: EditorImage[];
  setPhotos: (items: EditorImage[]) => void;
  detail: string;
  setDetail: (id: string) => void;
  sample: boolean;
  disabled: boolean;
};

export function PhotoEditor({ photos, setPhotos, detail, setDetail, sample, disabled }: EditorProps) {
  const [picked, setPicked] = useState("");
  const [dragging, setDragging] = useState("");
  const [target, setTarget] = useState("");
  const [error, setError] = useState("");
  const nextId = useRef(0);
  const urls = useRef(new Set<string>());
  const selected = photos.find(item => item.id === picked) ?? photos[0];
  const index = photos.indexOf(selected);
  useEffect(() => {
    const pending = urls.current;
    return () => pending.forEach(url => URL.revokeObjectURL(url));
  }, []);

  function add(files: File[]) {
    setError("");
    if (!files.length) return;
    if (photos.length + files.length > photoLimit) return setError("A work can have up to 12 photos. Choose a smaller batch.");
    if (files.some(file => !file.type.startsWith("image/") && !/\.hei[cf]$/i.test(file.name))) {
      return setError("Please select image files only.");
    }
    const items = files.map(file => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      return { id: "upload-" + ++nextId.current, file, preview: url, image: url };
    });
    setPhotos(sample && !photos.some(item => item.file) ? [...items, ...photos] : [...photos, ...items]);
    setPicked(items[0].id);
  }

  function remove() {
    if (!window.confirm("Remove this photo when you save the work?")) return;
    if (urls.current.delete(selected.image)) URL.revokeObjectURL(selected.image);
    if (detail === selected.id) setDetail("");
    setPhotos(photos.filter(item => item.id !== selected.id));
    setPicked(photos[index + 1]?.id ?? photos[index - 1]?.id ?? "");
  }

  return (
    <section className="photo-editor" aria-label="Photography">
      <div className="photo-heading">
        <h2>Photography <small>{photos.length} / {photoLimit}</small></h2>
        {photos.length < photoLimit && <label className="add-photo">
          <ImagePlus size={18} /> Add photos
          <input className="sr-only" type="file" accept="image/*,.heic,.heif" multiple disabled={disabled}
            onChange={event => {
              add(Array.from(event.currentTarget.files ?? []));
              event.currentTarget.value = "";
            }} />
        </label>}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {selected ? <>
        <img className="main-photo" src={selected.image} alt={"Selected photo " + (index + 1)} />
        <div className="photo-sort">
          {photos.map((item, place) => (
            <button type="button" className={target === item.id ? "drop-target" : ""} key={item.id}
              onClick={() => setPicked(item.id)} disabled={disabled} draggable={!disabled}
              aria-pressed={selected.id === item.id}
              aria-label={["Photo " + (place + 1), !place && "Cover", detail === item.id && "Frame detail"].filter(Boolean).join(", ")}
              onDragStart={event => {
                setDragging(item.id);
                event.dataTransfer.setData("text/plain", item.id);
                event.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={event => {
                if (!dragging) return;
                event.preventDefault();
                setTarget(item.id);
              }}
              onDragEnd={() => { setDragging(""); setTarget(""); }}
              onDrop={event => {
                event.preventDefault();
                if (!dragging || disabled) return;
                setPhotos(movePhoto(photos, photos.findIndex(photo => photo.id === dragging), place));
                setPicked(dragging);
                setDragging("");
                setTarget("");
              }}>
              <img src={item.preview} alt="" draggable={false} />
              {place === 0 && <span>Cover</span>}
              {detail === item.id && <Frame size={16} />}
            </button>
          ))}
        </div>
        <div className="photo-actions">
          <button type="button" disabled={disabled || index <= 0} onClick={() => setPhotos(movePhoto(photos, index, index - 1))} aria-label="Move photo earlier"><ArrowLeft size={17} /></button>
          <button type="button" disabled={disabled || index === photos.length - 1} onClick={() => setPhotos(movePhoto(photos, index, index + 1))} aria-label="Move photo later"><ArrowRight size={17} /></button>
          <button type="button" disabled={disabled || !index} onClick={() => setPhotos(movePhoto(photos, index, 0))}>{index === 0 ? <><Check size={15}/>Cover</> : "Set cover"}</button>
          <button type="button" disabled={disabled} aria-pressed={selected.id === detail} onClick={() => setDetail(selected.id === detail ? "" : selected.id)}>
            {selected.id === detail ? <Check size={15}/> : <Frame size={15}/>} Frame detail
          </button>
          <button type="button" className="remove-photo" disabled={disabled} onClick={remove} aria-label="Remove selected photo"><Trash2 size={17} /></button>
        </div>
        <p className="hint" aria-live="polite">Photo {index + 1} of {photos.length}. Drag or use the arrows to reorder. The first photo is the cover. Mark a close-up as the frame detail.</p>
      </> : <div className="photo-empty"><ImagePlus size={36}/><p>Start with a front view of the framed painting.</p></div>}
      {sample && <p className="sample-warning">The site uses a temporary frame example for this work. Adding your own photography replaces it. Remove the sample canvas too if you no longer want it in the gallery.</p>}
      <p className="hint">Include the whole frame in your cover photo. Add a corner, paint texture, side view or a photograph in a room. Changes go live when you save a published work.</p>
    </section>
  );
}
