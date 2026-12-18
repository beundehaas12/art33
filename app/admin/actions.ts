"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { validPlan, writeDescription } from "@/lib/photography";
import { statuses, type Status } from "@/lib/collection";
import { roundApplies, roundModes, type RoundApply, type RoundMode } from "@/lib/rental";
import { copyPage, paragraphs } from "@/lib/copy";
import { isDocumentSlug } from "@/lib/site";
import { createServiceClient, createSessionClient, supabaseUrl } from "@/lib/supabase";

export async function requireOwner() {
  const session = await createSessionClient();
  const { data: { user } } = await session.auth.getUser();
  if (!user) redirect("/admin/login");
  const service = createServiceClient();
  const { count } = await service.from("gallery_owners").select("user_id", { count: "exact", head: true });
  if (count === 0) {
    const { error } = await service.from("gallery_owners").insert({ user_id: user.id });
    if (error) redirect("/admin/login?error=owner");
    return user;
  }
  const { data } = await service.from("gallery_owners").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!data) redirect("/admin/login?error=owner");
  return user;
}

function problem(message: string) {
  return { error: message };
}

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = formData.get("next") === "/" ? "/" : "/admin";
  const session = await createSessionClient();
  const { error } = await session.auth.signInWithPassword({ email, password });
  if (error) redirect(next === "/" ? "/closed?error=1" : "/admin/login?error=1");
  redirect(next);
}

export async function setSiteClosed(formData: FormData) {
  await requireOwner();
  const closed = field(formData, "closed") === "1";
  const session = await createSessionClient();
  const { data, error } = await session.from("site_gate").update({ closed }).eq("id", 1).select("closed").single();
  if (error || !data) redirect("/admin?error=gate");
  revalidatePath("/", "layout");
}

export async function signOut() {
  const session = await createSessionClient();
  await session.auth.signOut();
  redirect("/admin/login");
}

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function eurosToCents(value: string) {
  if (!/^\d{1,7}$/.test(value)) return null;
  return Number(value) * 100;
}

function knownError(message: string) {
  if (message.includes("works_slug") || message.includes("duplicate key")) return "That address is already used.";
  if (message.includes("before publishing") || message.includes("month breaks") || message.includes("Both languages")) return message;
  return "Could not save the change.";
}

export async function saveWork(formData: FormData) {
  await requireOwner();
  const session = await createSessionClient();
  const existing = field(formData, "id");
  const artistName = field(formData, "artist");
  const title = field(formData, "title");
  const slug = field(formData, "slug");
  const year = Number(field(formData, "year"));
  const width = Number(field(formData, "width"));
  const height = Number(field(formData, "height"));
  const buy = eurosToCents(field(formData, "buy"));
  const rent = eurosToCents(field(formData, "rent"));
  const status = field(formData, "status");
  const returns = field(formData, "returns_on");
  const copy = {
    en: { origin: field(formData, "origin_en"), medium: field(formData, "medium_en"), alt: field(formData, "alt_en"), description: field(formData, "description_en") },
    nl: { origin: field(formData, "origin_nl"), medium: field(formData, "medium_nl"), alt: field(formData, "alt_nl"), description: field(formData, "description_nl") },
  };
  if (!artistName || !title || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
      !Number.isInteger(year) || year < 1900 || year > 2100 ||
      !Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1 ||
      buy === null || rent === null || !statuses.includes(status as Status) ||
      Object.values(copy.en).some((value) => !value) || Object.values(copy.nl).some((value) => !value)) {
    return problem("Check the fields and try again.");
  }
  if (returns && !/^\d{4}-\d{2}-\d{2}$/.test(returns)) return problem("Check the return date.");
  type ImageRow = {
    id: string; work_id: string; sort: number; canvas_path: string; preview_path: string;
    width_px: number; height_px: number;
  };
  const existingRows: ImageRow[] = [];
  if (existing) {
    const current = await session.from("work_images")
      .select("id, work_id, sort, canvas_path, preview_path, width_px, height_px")
      .eq("work_id", existing).order("sort");
    if (current.error) return problem("Could not load the current photos. Please refresh.");
    existingRows.push(...current.data);
  }
  const plan = {
    order: formData.getAll("photo").map(String),
    removed: formData.getAll("removed").map(String),
    detail: field(formData, "detail"),
  };
  const added = formData.getAll("upload").map(String);
  const files = formData.getAll("image");
  if (!validPlan(plan, existingRows.map(row => row.id), added)) return problem("The photo selection changed. Refresh and try again.");
  if (files.length !== added.length || files.some(file => !(file instanceof File) || !file.size || file.size > 10 * 1024 * 1024)) {
    return problem("Please select valid photos up to 10 MB each.");
  }
  const published = formData.get("published") === "on";
  if (published && !plan.order.length) return problem("Add a cover photo before publishing.");
  const frame = (locale: string) => ({
    material: field(formData, "material_" + locale),
    finish: field(formData, "finish_" + locale),
    story: field(formData, "story_" + locale) || undefined,
  });
  const frames = { en: frame("en"), nl: frame("nl") };
  if (published && (["material", "finish"] as const).some(key => Boolean(frames.en[key]) !== Boolean(frames.nl[key]))) {
    return problem("Please enter frame details in both languages before publishing.");
  }

  // Decode before making changes so a corrupt file does not create a partial work.
  const processed: Awaited<ReturnType<typeof resizedPhoto>>[] = [];
  for (const file of files) {
    try {
      processed.push(await resizedPhoto(file as File));
    } catch {
      return problem("Could not read " + (file as File).name + ". Please choose a JPEG, PNG or WebP.");
    }
  }

  let artistId: string | undefined;
  const found = await session.from("artists").select("id").eq("name", artistName).maybeSingle();
  if (found.data) artistId = found.data.id;
  else {
    const created = await session.from("artists").insert({ name: artistName }).select("id").single();
    if (created.error || !created.data) return problem(knownError(created.error?.message ?? ""));
    artistId = created.data.id;
  }

  const row = {
    artist_id: artistId,
    slug, title, year,
    width_cm: width, height_cm: height,
    buy_cents: buy, rent_monthly_cents: rent,
    status, returns_on: status === "rented" && returns ? returns : null,
  };

  let id = existing;
  if (!id) {
    const inserted = await session.from("works").insert({ ...row, published: false }).select("id").single();
    if (inserted.error || !inserted.data) return problem(knownError(inserted.error?.message ?? ""));
    id = inserted.data.id;
  }

  const records = new Map(existingRows.map(item => [item.id, item]));
  const bucket = session.storage.from("artworks");
  const staged: string[] = [];
  for (const [i, image] of processed.entries()) {
    const imageId = crypto.randomUUID();
    const canvasPath = `${id}/${imageId}/canvas.webp`;
    const previewPath = `${id}/${imageId}/preview.webp`;
    const stored = await Promise.all([
      bucket.upload(canvasPath, image.canvas.data, { contentType: "image/webp" }),
      bucket.upload(previewPath, image.preview, { contentType: "image/webp" }),
    ]);
    if (!stored[0].error) staged.push(canvasPath);
    if (!stored[1].error) staged.push(previewPath);
    if (stored.some(result => result.error)) {
      if (staged.length) await bucket.remove(staged);
      backToWork(id, "Could not upload the selected photos. Please try again.");
    }
    records.set(added[i], {
      id: imageId, work_id: id, sort: 0,
      canvas_path: canvasPath, preview_path: previewPath,
      width_px: image.canvas.info.width, height_px: image.canvas.info.height,
    });
  }

  if (plan.order.length && (plan.removed.length || plan.order.some((key, index) => existingRows[index]?.id !== key))) {
    // Use an unused range in one upsert so swapping two photos cannot violate
    // the unique (work_id, sort) constraint, even temporarily.
    const first = existingRows.length ? Math.min(...existingRows.map(item => item.sort)) - plan.order.length : 0;
    const rows = plan.order.map((key, index) => ({ ...records.get(key)!, sort: first + index }));
    const photos = await session.from("work_images").upsert(rows, { onConflict: "id" });
    if (photos.error) {
      if (staged.length) await bucket.remove(staged);
      backToWork(id, "Could not save your photo order. Please refresh and try again.");
    }
  }
  const detail = records.get(plan.detail)?.canvas_path ?? "";
  const copies = await session.from("work_copy").upsert((["en", "nl"] as const).map(locale => ({
    work_id: id, locale, ...copy[locale],
    description: writeDescription(copy[locale].description, frames[locale], detail),
  })));
  if (copies.error) backToWork(id, knownError(copies.error.message));

  const saved = await session.from("works").update({ ...row, published }).eq("id", id);
  if (saved.error) backToWork(id, knownError(saved.error.message));
  if (plan.removed.length) {
    const removed = await session.from("work_images").delete().eq("work_id", id).in("id", plan.removed);
    if (removed.error) backToWork(id, "Your photos were saved, but some old photos could not be removed.");
    const paths = existingRows.filter(item => plan.removed.includes(item.id))
      .flatMap(item => [item.canvas_path, item.preview_path]);
    if (paths.length) await bucket.remove(paths);
  }
  revalidatePath("/", "layout");
  revalidatePath(`/work/${slug}`);
  redirect(`/admin/works/${id}`);
}

export async function deleteWork(formData: FormData) {
  await requireOwner();
  const id = field(formData, "id");
  const session = await createSessionClient();
  const images = await session.from("work_images").select("canvas_path, preview_path").eq("work_id", id);
  const paths = (images.data ?? []).flatMap((row) => [row.canvas_path, row.preview_path]);
  if (paths.length) await session.storage.from("artworks").remove(paths);
  const removed = await session.from("works").delete().eq("id", id);
  if (removed.error) redirect(`/admin/works/${id}?error=1`);
  revalidatePath("/", "layout");
  redirect("/admin");
}

function backToWork(workId: string, message: string): never {
  redirect(`/admin/works/${workId}?error=${encodeURIComponent(message)}`);
}

async function resizedPhoto(upload: File) {
  const source = sharp(Buffer.from(await upload.arrayBuffer())).autoOrient();
  const canvas = await source.clone().resize(2400, 2400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 91 }).toBuffer({ resolveWithObject: true });
  const preview = await source.clone().resize(760, 760, { fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
  return { canvas, preview };
}

export async function savePricing(_state: { error: string } | null, formData: FormData) {
  await requireOwner();
  const session = await createSessionClient();
  const months = formData.getAll("min_months").map(String);
  const discounts = formData.getAll("discount_percent").map(String);
  const rows = months.map((month, index) => ({ min_months: Number(month), discount_percent: Number(discounts[index]) }));
  const roundTo = Number(field(formData, "round_to_cents"));
  const roundMode = field(formData, "round_mode");
  const roundApply = field(formData, "round_apply");
  if ((roundTo !== 1 && roundTo !== 100) || !roundModes.includes(roundMode as RoundMode) || !roundApplies.includes(roundApply as RoundApply)) {
    return problem("Check the rounding rule.");
  }
  const replaced = await session.rpc("replace_rental_tiers", { rows });
  if (replaced.error) return problem(knownError(replaced.error.message));
  const priced = await session.from("rental_pricing").update({
    round_to_cents: roundTo, round_mode: roundMode, round_apply: roundApply,
  }).eq("id", 1);
  if (priced.error) return problem(knownError(priced.error.message));
  revalidatePath("/", "layout");
  redirect("/admin/pricing");
}

export async function saveDocument(_state: { error: string } | null, formData: FormData) {
  await requireOwner();
  const slug = field(formData, "slug");
  if (!isDocumentSlug(slug)) return problem("Unknown page.");
  const session = await createSessionClient();
  const saved = await session.rpc("save_document", {
    p_slug: slug,
    p_title_nl: field(formData, "title_nl"),
    p_body_nl: String(formData.get("body_nl") ?? ""),
    p_title_en: field(formData, "title_en"),
    p_body_en: String(formData.get("body_en") ?? ""),
    p_published: formData.get("published") === "on",
  });
  if (saved.error) return problem(knownError(saved.error.message));
  revalidatePath("/", "layout");
  revalidatePath(`/${slug}`);
  redirect(`/admin/pages/${slug}`);
}

const siteImagePaths: Record<string, string> = {
  brandLogo: "site/logo.webp",
  workshopPhoto: "site/workshop.webp",
};

async function storeSiteImage(file: File, key: string) {
  const path = siteImagePaths[key];
  if (!path) throw new Error("Unknown image.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Please choose an image up to 10 MB.");
  let webp: Buffer;
  try {
    webp = await sharp(Buffer.from(await file.arrayBuffer())).autoOrient()
      .resize(2000, 2000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
  } catch {
    throw new Error("Could not read " + file.name + ". Please choose a JPEG, PNG or WebP.");
  }
  const session = await createSessionClient();
  const stored = await session.storage.from("artworks").upload(path, webp, { contentType: "image/webp", upsert: true });
  if (stored.error) throw new Error("Could not upload the image. Please try again.");
  return `${supabaseUrl()}/storage/v1/object/public/artworks/${path}?v=${Date.now()}`;
}

export async function saveCopy(_state: { error: string } | null, formData: FormData) {
  await requireOwner();
  const slug = field(formData, "slug");
  const page = copyPage(slug);
  if (!page || page.kind !== "copy") return problem("Unknown page.");
  const rows = [];
  for (const item of page.fields) {
    if (item.image) {
      const file = formData.get(`file:${item.key}`);
      let value = field(formData, `image:${item.key}`);
      if (file instanceof File && file.size > 0) {
        try {
          value = await storeSiteImage(file, item.key);
        } catch (reason) {
          return problem(reason instanceof Error ? reason.message : "Could not upload the image.");
        }
      }
      if (!value) return problem(`Choose a ${item.label}.`);
      rows.push({ key: item.key, locale: "nl", value }, { key: item.key, locale: "en", value });
      continue;
    }
    const nl = String(formData.get(`nl:${item.key}`) ?? "").trim();
    const en = String(formData.get(`en:${item.key}`) ?? "").trim();
    if (!nl || !en || (item.key === "story" && (!paragraphs(nl).length || !paragraphs(en).length))) {
      return problem(`Both languages need “${item.label}”.`);
    }
    rows.push({ key: item.key, locale: "nl", value: item.key === "story" ? paragraphs(nl).join("\n\n") : nl });
    rows.push({ key: item.key, locale: "en", value: item.key === "story" ? paragraphs(en).join("\n\n") : en });
  }
  const session = await createSessionClient();
  const saved = await session.rpc("save_site_copy", { rows });
  if (saved.error) return problem(knownError(saved.error.message));
  revalidatePath("/", "layout");
  redirect(`/admin/pages/${slug}`);
}

export async function saveQuestions(_state: { error: string } | null, formData: FormData) {
  await requireOwner();
  const guideNl = String(formData.get("guide_nl") ?? "").trim();
  const guideEn = String(formData.get("guide_en") ?? "").trim();
  if (!guideNl || !guideEn) return problem("Both languages need the heading.");
  const questionNl = formData.getAll("question_nl").map((value) => String(value).trim());
  const answerNl = formData.getAll("answer_nl").map((value) => String(value).trim());
  const questionEn = formData.getAll("question_en").map((value) => String(value).trim());
  const answerEn = formData.getAll("answer_en").map((value) => String(value).trim());
  if (new Set([questionNl.length, answerNl.length, questionEn.length, answerEn.length]).size !== 1) {
    return problem("Both languages need a question and an answer.");
  }
  const rows = questionNl.map((question, index) => ({
    question_nl: question,
    answer_nl: answerNl[index],
    question_en: questionEn[index],
    answer_en: answerEn[index],
  }));
  if (rows.some((row) => !row.question_nl || !row.answer_nl || !row.question_en || !row.answer_en)) {
    return problem("Both languages need a question and an answer.");
  }
  const session = await createSessionClient();
  const saved = await session.rpc("save_questions", { p_guide_nl: guideNl, p_guide_en: guideEn, rows });
  if (saved.error) return problem(knownError(saved.error.message));
  revalidatePath("/", "layout");
  redirect("/admin/pages/questions");
}

const inbox = ["new", "contacted", "closed"];

export async function saveEnquiry(formData: FormData) {
  await requireOwner();
  const id = field(formData, "id");
  const status = field(formData, "inbox_status");
  if (!inbox.includes(status)) return problem("Choose a status.");
  const session = await createSessionClient();
  const saved = await session.from("enquiries").update({
    inbox_status: status,
    owner_note: field(formData, "owner_note") || null,
  }).eq("id", id).select("id").single();
  if (saved.error) return problem("Could not save the enquiry.");
  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function deleteEnquiry(formData: FormData) {
  await requireOwner();
  const id = field(formData, "id");
  const session = await createSessionClient();
  const removed = await session.from("enquiries").delete().eq("id", id).select("id").single();
  if (removed.error) return problem("Could not delete the enquiry.");
  revalidatePath("/admin", "layout");
  return { error: null };
}
