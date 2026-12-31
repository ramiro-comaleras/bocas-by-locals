import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

export const MEDIA_BUCKET = "media";

const ALLOWED = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
} as const;

export const uploadRequestSchema = z.object({
  contentType: z.enum(Object.keys(ALLOWED) as [keyof typeof ALLOWED, ...(keyof typeof ALLOWED)[]]),
  folder: z.enum(["experiences", "restaurants", "hero", "site"]),
  size: z.number().int().min(1).max(50 * 1024 * 1024, "El archivo supera 50 MB"),
});

/**
 * URL de subida firmada (válida 2 h) para el bucket "media". La genera el servidor con la
 * service role después de requireAdmin(); el navegador sube directo a Supabase.
 */
export async function createSignedUpload(input: z.infer<typeof uploadRequestSchema>) {
  const ext = ALLOWED[input.contentType];
  const now = new Date();
  const path = `${input.folder}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${ext}`;
  const supabase = createAdminClient();
  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? "No se pudo preparar la subida");
  const { data: publicUrl } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return { path, token: data.token, publicUrl: publicUrl.publicUrl };
}
