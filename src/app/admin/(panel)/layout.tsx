import { ShieldX } from "lucide-react";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/admin-nav";
import { Logo } from "@/components/site/logo";
import { buttonClasses } from "@/components/ui/button";
import { getAdminSession } from "@/lib/admin/auth";
import { signOut } from "../actions";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const session = await getAdminSession();
  if (session.status === "anonymous") redirect("/admin/login");

  if (session.status === "forbidden") {
    return (
      <main className="flex min-h-dvh items-center justify-center p-5">
        <div className="max-w-md rounded-card bg-white p-8 text-center shadow-card">
          <Logo />
          <ShieldX aria-hidden="true" className="mx-auto mt-6 h-12 w-12 text-terracota" />
          <h1 className="mt-3 text-2xl">Sin acceso</h1>
          <p className="mt-2 text-mar/80">
            {session.email} no está autorizado para usar el panel. Si es un error, pedí que lo agreguen a ADMIN_EMAILS.
          </p>
          <form action={signOut} className="mt-6">
            <button type="submit" className={buttonClasses("dark", "md")}>
              Salir
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <div className="lg:flex">
      <AdminNav email={session.email} signOut={signOut} />
      <main id="main" className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        {children}
      </main>
    </div>
  );
}
