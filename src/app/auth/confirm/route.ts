import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { safeAdminPath } from "@/lib/admin/auth";
import { serverEnv } from "@/lib/env";
import { createSessionClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const TYPES: EmailOtpType[] = ["email", "magiclink", "signup", "invite", "recovery", "email_change"];

/**
 * Magic link con token_hash (plantilla supabase/templates/magic_link.html).
 * Funciona aunque el link se abra en otro navegador o dispositivo.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const next = safeAdminPath(url.searchParams.get("next"));
  const site = serverEnv.siteUrl();
  if (tokenHash && type && TYPES.includes(type)) {
    const supabase = await createSessionClient();
    const { error } = supabase ? await supabase.auth.verifyOtp({ type, token_hash: tokenHash }) : { error: new Error("sin supabase") };
    if (!error) return NextResponse.redirect(`${site}${next}`);
    console.error("[auth/confirm]", error.message);
  }
  return NextResponse.redirect(`${site}/admin/login?error=link`);
}
