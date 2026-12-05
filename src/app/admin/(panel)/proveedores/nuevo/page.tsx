import type { Metadata } from "next";
import { ProviderForm } from "@/components/admin/provider-form";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Nuevo proveedor" };

export default async function NewProviderPage() {
  await requireAdmin();
  return (
    <>
      <PageTitle title="Nuevo proveedor" />
      <ProviderForm />
    </>
  );
}
