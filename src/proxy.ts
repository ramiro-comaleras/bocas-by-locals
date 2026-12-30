import { createServerClient } from "@supabase/ssr";
import createIntlMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { REF_COOKIE, REF_COOKIE_MAX_AGE, sanitizeRef } from "./lib/source-ref";

const intl = createIntlMiddleware(routing);

/** Refresca la sesión de Supabase en /admin (patrón oficial de @supabase/ssr). */
async function refreshAdminSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });
  // No poner lógica entre createServerClient y getUser (ver docs de Supabase SSR).
  await supabase.auth.getUser();
  return response;
}

export default async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return refreshAdminSession(request);
  }

  const response = intl(request);

  const ref = sanitizeRef(searchParams.get("ref"));
  if (ref) {
    response.cookies.set(REF_COOKIE, ref, {
      maxAge: REF_COOKIE_MAX_AGE,
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
    });
  }
  return response;
}

export const config = {
  // Todo menos API, archivos estáticos, la respuesta del proveedor (/p) y del restaurante (/r) y el callback de auth.
  matcher: ["/((?!api|_next|_vercel|p/|r/|auth/|.*\\..*).*)"],
};
