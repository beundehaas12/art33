export type Frame = { material: string; finish: string; story?: string };
export const emptyFrame: Frame = { material: "", finish: "" };
export type Photo = {
  image: string;
  preview: string;
  width?: number;
  height?: number;
  kind?: "cover" | "detail" | "canvas" | "texture" | "photo";
  // A cropped area of a sample photograph, never applied to a customer's upload.
  sampleFrame?: { asset: string; outer: string; opening?: string };
  sampleCrop?: "corner" | "texture";
};
export const photoLimit = 12;

// work_copy.description is the existing per-language text column. Older works
// contain plain text. The versioned document keeps the frame specifications with the text and
// references a photo by its stable storage path, independently of display order.
export function readDescription(value: string) {
  if (value.startsWith("{")) {
    try {
      const doc = JSON.parse(value);
      if (doc.format === "art33/work/v1" && typeof doc.text === "string" &&
          typeof doc.framePhoto === "string" && typeof doc.frame?.material === "string" &&
          typeof doc.frame.finish === "string" && (doc.frame.story === undefined || typeof doc.frame.story === "string")) {
        return { description: doc.text as string, frame: doc.frame as Frame, framePhoto: doc.framePhoto as string };
      }
    } catch { /* Plain text starting with a brace. */ }
  }
  return { description: value, frame: { ...emptyFrame }, framePhoto: "" };
}

export function writeDescription(text: string, frame: Frame, framePhoto: string) {
  if (!framePhoto && !frame.material && !frame.finish && !frame.story && readDescription(text).description === text) return text;
  return JSON.stringify({ format: "art33/work/v1", text, frame, framePhoto });
}

export function movePhoto<T>(photos: readonly T[], from: number, to: number) {
  const result = [...photos];
  if (from >= 0 && from < photos.length && to >= 0 && to < photos.length) {
    result.splice(to, 0, ...result.splice(from, 1));
  }
  return result;
}

export type PhotoPlan = { order: string[]; removed: string[]; detail: string };

export function validPlan(plan: PhotoPlan, saved: string[], added: string[]) {
  const { order, removed, detail } = plan;
  const all = [...order, ...removed];
  return order.length <= photoLimit && all.length === saved.length + added.length &&
    all.every(Boolean) && new Set(added).size === added.length &&
    new Set(all).size === all.length && saved.every(id => all.includes(id)) &&
    added.every(id => order.includes(id) && !saved.includes(id)) &&
    (!detail || order.includes(detail));
}
