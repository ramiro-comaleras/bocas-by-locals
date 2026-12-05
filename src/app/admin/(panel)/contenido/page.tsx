import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { ContentForm } from "@/components/admin/content-form";
import { Flash, PageTitle } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/auth";
import { parseSiteSettings } from "@/lib/content/site-settings";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Contenido del home" };

export default async function ContentPage({ searchParams }: PageProps<"/admin/contenido">) {
  await requireAdmin();
  const { ok, error } = await searchParams;
  const supabase = createAdminClient();
  const [{ data: settings }, { data: experiences }] = await Promise.all([
    supabase.from("site_settings").select("data,updated_at").eq("id", 1).maybeSingle(),
    supabase.from("experiences").select("id,title_es,status").neq("status", "archived").order("sort_order").order("title_es"),
  ]);
  const values = parseSiteSettings(settings?.data ?? {});

  return (
    <>
      <PageTitle
        title="Contenido del home"
        description="Hero, destacadas, Quiénes somos, preguntas frecuentes, contacto y política general."
        actions={
          <a href="/es" target="_blank" rel="noopener noreferrer" className={buttonClasses("ghost", "sm", "ring-1 ring-mar/15")}>
            Ver el home <ExternalLink aria-hidden="true" className="h-4 w-4" />
          </a>
        }
      />
      <Flash ok={ok} error={error} />
      <ContentForm
        key={settings?.updated_at ?? "new"}
        initial={values}
        experiences={(experiences ?? []).map((e) => ({ id: e.id, title: e.title_es, status: e.status }))}
      />
    </>
  );
}
