"use server";

import { z } from "zod";
import { isAdminEmail, serverEnv } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { createSessionClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" } | { status: "sent"; email: string } | { status: "error"; message: string };

const schema = z.object({ email: z.string().trim().toLowerCase().email() });

/**
 * Pide el magic link. Solo se envía a emails de ADMIN_EMAILS, pero la respuesta es la misma
 * para cualquier email (no revela quién tiene acceso).
 */
export async function requestMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { status: "error", message: "Ingresá un email válido." };
  const { email } = parsed.data;
  if (!(await rateLimit("login", 5, 600))) return { status: "error", message: "Demasiados intentos. Esperá unos minutos." };

  if (isAdminEmail(email)) {
    const supabase = await createSessionClient();
    if (!supabase) return { status: "error", message: "Supabase no está configurado (ver README)." };
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, emailRedirectTo: `${serverEnv.siteUrl()}/auth/callback?next=/admin` },
    });
    if (error) {
      console.error("[admin-login]", error.message);
      return { status: "error", message: "No pudimos enviar el email. Probá de nuevo en unos minutos." };
    }
  }
  return { status: "sent", email };
}
