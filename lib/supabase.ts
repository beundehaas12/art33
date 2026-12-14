import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error("Missing " + name);
  return value;
}

export function supabaseUrl() {
  return required("SUPABASE_URL");
}

export function relatedName(value: unknown) {
  const row = Array.isArray(value) ? value[0] : value;
  return row && typeof row === "object" && "name" in row && typeof row.name === "string" ? row.name : "";
}

export type StoredImage = { id?: string; sort: number; canvas_path: string; preview_path: string };

export function orderedImages(value: unknown): StoredImage[] {
  const rows = Array.isArray(value) ? value : value ? [value] : [];
  return rows.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const canvas = "canvas_path" in row && typeof row.canvas_path === "string" ? row.canvas_path : "";
    const preview = "preview_path" in row && typeof row.preview_path === "string" ? row.preview_path : "";
    if (!canvas || !preview) return [];
    const sort = "sort" in row && typeof row.sort === "number" ? row.sort : 0;
    const id = "id" in row && typeof row.id === "string" ? row.id : undefined;
    return [{ id, sort, canvas_path: canvas, preview_path: preview }];
  }).sort((a, b) => a.sort - b.sort || a.canvas_path.localeCompare(b.canvas_path));
}

export function artworkUrl(path: string) {
  return `${supabaseUrl()}/storage/v1/object/public/artworks/${path}`;
}

export function createPublicClient() {
  return createClient(supabaseUrl(), required("SUPABASE_ANON_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createServiceClient() {
  return createClient(supabaseUrl(), required("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function createSessionClient() {
  const jar = await cookies();
  return createServerClient(supabaseUrl(), required("SUPABASE_ANON_KEY"), {
    cookies: {
      getAll() {
        return jar.getAll();
      },
      setAll(batch) {
        try {
          for (const { name, value, options } of batch) jar.set(name, value, options);
        } catch {
          // A Server Component cannot write cookies. The proxy refreshes them.
        }
      },
    },
  });
}
