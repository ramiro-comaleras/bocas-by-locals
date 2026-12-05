"use server";

import { requireAdmin } from "@/lib/admin/auth";
import { createSignedUpload, uploadRequestSchema } from "@/lib/admin/media";

export type UploadTicket = { ok: true; path: string; token: string; publicUrl: string } | { ok: false; error: string };

/** Pide una URL firmada para subir una foto o video desde el panel. */
export async function requestUpload(input: { contentType: string; folder: string; size: number }): Promise<UploadTicket> {
  await requireAdmin();
  const parsed = uploadRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Archivo no permitido" };
  try {
    return { ok: true, ...(await createSignedUpload(parsed.data)) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
