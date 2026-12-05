import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ProviderForm } from "@/components/admin/provider-form";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Editar proveedor" };

export default async function EditProviderPage({ params }: PageProps<"/admin/proveedores/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const { data: provider } = await createAdminClient().from("providers").select("*").eq("id", id).maybeSingle();
  if (!provider) notFound();
  return (
    <>
      <Link href="/admin/proveedores" className="tap -ml-2 mb-2 inline-flex items-center gap-2 rounded-lg px-2 text-sm font-semibold text-mar/75 hover:text-mar">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Proveedores
      </Link>
      <PageTitle title={provider.name} />
      <ProviderForm provider={provider} />
    </>
  );
}
