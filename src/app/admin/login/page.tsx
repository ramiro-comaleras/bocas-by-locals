import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/site/logo";
import { getAdminSession } from "@/lib/admin/auth";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Entrar" };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const session = await getAdminSession();
  if (session.status === "ok") redirect("/admin");
  const { error } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <div className="w-full max-w-md rounded-card bg-white p-8 shadow-card">
        <Logo />
        <h1 className="mt-6 text-3xl">Entrar al panel</h1>
        <p className="mt-2 text-mar/80">Te mandamos un link mágico por email. No hace falta contraseña.</p>
        {error === "link" ? (
          <p role="alert" className="mt-4 rounded-2xl bg-error-soft p-3 text-sm font-semibold text-error">
            El link venció o ya se usó. Pedí uno nuevo.
          </p>
        ) : null}
        {session.status === "forbidden" ? (
          <p role="alert" className="mt-4 rounded-2xl bg-arena p-3 text-sm font-semibold text-terracota">
            {session.email} no tiene acceso al panel. Si tendría que tenerlo, pedí que lo agreguen a ADMIN_EMAILS.
          </p>
        ) : null}
        <LoginForm />
      </div>
    </main>
  );
}
