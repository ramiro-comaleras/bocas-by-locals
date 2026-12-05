import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serverEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Cliente anónimo para lecturas públicas desde Server Components.
 * Respeta RLS: solo ve experiencias publicadas, categorías, horarios, bloqueos y site_settings.
 * No usa cookies, así las páginas públicas pueden ser estáticas (ISR).
 */
let cached: SupabaseClient<Database> | null = null;

export function isPublicSupabaseConfigured(): boolean {
  return !!serverEnv.supabaseUrl() && !!serverEnv.supabaseAnonKey();
}

export function createPublicClient(): SupabaseClient<Database> | null {
  if (cached) return cached;
  const url = serverEnv.supabaseUrl();
  const key = serverEnv.supabaseAnonKey();
  if (!url || !key) return null;
  cached = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return cached;
}
