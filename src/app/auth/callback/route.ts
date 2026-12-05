import { NextResponse } from "next/server";
import { safeAdminPath } from "@/lib/admin/auth";
import { serverEnv } from "@/lib/env";
import { createSessionClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Magic link con PKCE (plantilla por defecto de Supabase): intercambia ?code= por la sesión. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeAdminPath(url.searchParams.get("next"));
  const site = serverEnv.siteUrl();
  if (code) {
    const supabase = await createSessionClient();
    const { error } = supabase ? await supabase.auth.exchangeCodeForSession(code) : { error: new Error("sin supabase") };
    if (!error) return NextResponse.redirect(`${site}${next}`);
    console.error("[auth/callback]", error.message);
  }
  return NextResponse.redirect(`${site}/admin/login?error=link`);
}
