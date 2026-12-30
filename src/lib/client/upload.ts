"use client";

import { requestUpload } from "@/app/admin/media-actions";
import { createBrowserSupabase } from "@/lib/supabase/browser";

/**
 * Redimensiona una foto en el navegador antes de subirla (lado mayor ≤ 2000 px, WebP).
 * Así las fotos del celular (5–10 MB) quedan en ~300–600 KB. Los GIF y videos no se tocan.
 */
export async function resizeImage(file: File, maxSize = 2000, quality = 0.85): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

/** Sube un archivo al bucket "media" con una URL firmada del servidor. Devuelve la URL pública. */
export async function uploadMedia(file: File, folder: "experiences" | "restaurants" | "hero" | "site"): Promise<string> {
  const blob = await resizeImage(file);
  const contentType = blob.type || file.type;
  const ticket = await requestUpload({ contentType, folder, size: blob.size });
  if (!ticket.ok) throw new Error(ticket.error);
  const { error } = await createBrowserSupabase().storage.from("media").uploadToSignedUrl(ticket.path, ticket.token, blob, { contentType });
  if (error) throw new Error(error.message);
  return ticket.publicUrl;
}
