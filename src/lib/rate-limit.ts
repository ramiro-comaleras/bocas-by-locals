import "server-only";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

/** IP del visitante (Vercel pone x-forwarded-for / x-real-ip). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

/**
 * Límite básico de intentos por IP con ventana fija, guardado en Postgres
 * (funciona aunque haya varias instancias del servidor). Si la base falla, deja pasar.
 */
export async function rateLimit(scope: string, max: number, windowSeconds: number): Promise<boolean> {
  try {
    const ip = await clientIp();
    const { data, error } = await createAdminClient().rpc("hit_rate_limit", {
      p_key: `${scope}:${ip}`,
      p_max: max,
      p_window_seconds: windowSeconds,
    });
    if (error) throw error;
    return data !== false;
  } catch (error) {
    console.error("[rate-limit]", error instanceof Error ? error.message : error);
    return true;
  }
}
