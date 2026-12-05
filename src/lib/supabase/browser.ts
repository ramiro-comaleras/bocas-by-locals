"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

/**
 * Cliente del navegador (clave anónima). En el panel solo se usa para subir archivos
 * a URLs firmadas que genera el servidor. Nunca lee reservas ni proveedores.
 */
export function createBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase no está configurado en el navegador.");
  return createBrowserClient<Database>(url, key);
}
