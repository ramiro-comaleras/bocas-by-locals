import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serverEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Cliente con la service role key. SOLO servidor.
 * Lee y escribe reservas, proveedores y liquidaciones (que el público no puede ver).
 * Usarlo únicamente después de validar la entrada con zod y, en el panel, después de requireAdmin().
 */
let cached: SupabaseClient<Database> | null = null;

export function isSupabaseConfigured(): boolean {
  return !!serverEnv.supabaseUrl() && !!serverEnv.supabaseServiceRoleKey();
}

export function createAdminClient(): SupabaseClient<Database> {
  if (cached) return cached;
  const url = serverEnv.supabaseUrl();
  const key = serverEnv.supabaseServiceRoleKey();
  if (!url || !key) {
    throw new Error("Supabase no está configurado (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).");
  }
  cached = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "x-application-name": "bocas-by-locals-server" } },
  });
  return cached;
}
