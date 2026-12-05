import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { serverEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Cliente con la sesión del usuario (cookies). Se usa solo para la autenticación del panel
 * (magic link). Los datos del panel se leen con el cliente admin después de requireAdmin().
 */
export async function createSessionClient() {
  const url = serverEnv.supabaseUrl();
  const key = serverEnv.supabaseAnonKey();
  if (!url || !key) return null;
  const cookieStore = await cookies();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Llamado desde un Server Component: el proxy refresca la sesión.
        }
      },
    },
  });
}
