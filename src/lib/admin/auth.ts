import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isAdminEmail } from "@/lib/env";
import { createSessionClient } from "@/lib/supabase/server";

export type AdminSession = { status: "anonymous" } | { status: "forbidden"; email: string } | { status: "ok"; email: string };

/**
 * Sesión del panel. El usuario se valida contra Supabase Auth (getUser verifica el JWT en el
 * servidor de Auth) y su email tiene que estar en ADMIN_EMAILS.
 */
export const getAdminSession = cache(async (): Promise<AdminSession> => {
  const supabase = await createSessionClient();
  if (!supabase) return { status: "anonymous" };
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) return { status: "anonymous" };
  const email = data.user.email.toLowerCase();
  return isAdminEmail(email) ? { status: "ok", email } : { status: "forbidden", email };
});

/**
 * Llamar al principio de TODA página, acción o ruta del panel.
 * Sin sesión → login. Con sesión pero sin permiso → error (la UI muestra "sin acceso").
 */
export async function requireAdmin(): Promise<{ email: string; actor: string }> {
  const session = await getAdminSession();
  if (session.status === "anonymous") redirect("/admin/login");
  if (session.status === "forbidden") throw new Error("Sin acceso al panel.");
  return { email: session.email, actor: `admin:${session.email}` };
}

/** Para route handlers (CSV): no redirige, responde 401/403. */
export async function adminOrNull(): Promise<{ email: string; actor: string } | null> {
  const session = await getAdminSession();
  return session.status === "ok" ? { email: session.email, actor: `admin:${session.email}` } : null;
}

/** Solo permite redirigir dentro del panel (evita redirecciones abiertas). */
export function safeAdminPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/admin") || next.startsWith("//")) return "/admin";
  return next;
}
