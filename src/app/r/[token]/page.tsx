import { CalendarDays, CheckCircle2, Clock, MessageSquare, Phone, Users, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { SubmitButton } from "@/components/admin/buttons";
import { Logo } from "@/components/site/logo";
import { bookingTokenSecret } from "@/lib/env";
import { loadReservation } from "@/lib/restaurants/context";
import { RESERVATION_LABEL_ES, isReservationStatus } from "@/lib/restaurants/status";
import { verifyReservationToken } from "@/lib/restaurants/token";
import { isSupabaseConfigured } from "@/lib/supabase/admin";
import { formatLongDate, formatTime } from "@/lib/time";
import { restaurantRespond } from "./actions";

export const dynamic = "force-dynamic";

function Shell({ title, body, tone = "warn", children }: { title: string; body?: string; tone?: "ok" | "warn" | "none"; children?: ReactNode }) {
  return (
    <main className="mx-auto max-w-lg px-5 py-10">
      <Logo />
      <div className="mt-8 rounded-card bg-white p-6 shadow-card">
        {tone === "ok" ? <CheckCircle2 aria-hidden="true" className="mb-3 h-12 w-12 text-palmera" /> : null}
        {tone === "warn" ? <XCircle aria-hidden="true" className="mb-3 h-12 w-12 text-terracota" /> : null}
        <h1 className="text-3xl">{title}</h1>
        {body ? <p className="mt-2 text-mar/85">{body}</p> : null}
        {children}
      </div>
    </main>
  );
}

/**
 * Página que abre el restaurante desde el email. Abrirla no confirma nada (los escáneres de links
 * también la abren): hay que tocar un botón.
 */
export default async function RestaurantRespondPage({ params, searchParams }: PageProps<"/r/[token]">) {
  const { token } = await params;
  const { limit } = await searchParams;
  if (!isSupabaseConfigured()) return <Shell title="El sistema no está configurado." />;
  if (limit) return <Shell title="Demasiados intentos" body="Probá de nuevo en unos minutos." />;

  const verified = verifyReservationToken(token, "restaurant", bookingTokenSecret());
  if (!verified.ok) {
    return verified.reason === "expired" ? (
      <Shell title="Este link venció" body="Los links sirven 48 horas. Escribile al equipo de Bocas by Locals para responder." />
    ) : (
      <Shell title="Este link no es válido" body="Abrí el botón del último email que te mandamos." />
    );
  }
  const ctx = await loadReservation(verified.id);
  if (!ctx) return <Shell title="No encontramos esta reserva" />;
  const { reservation: r, restaurant } = ctx;

  const details = (
    <ul className="mt-5 space-y-2.5">
      {(
        [
          [CalendarDays, formatLongDate(r.date, "es")],
          [Clock, formatTime(r.time, "es")],
          [Users, `${r.people} ${r.people === 1 ? "persona" : "personas"}`],
          [Phone, `${r.customer_name} · ${r.customer_whatsapp}`],
          ...(r.notes ? [[MessageSquare, r.notes] as const] : []),
        ] as const
      ).map(([Icon, text]) => (
        <li key={text} className="flex items-start gap-3">
          <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-palmera" />
          {text}
        </li>
      ))}
    </ul>
  );

  if (r.status === "confirmed") {
    return (
      <Shell tone="ok" title="Mesa confirmada" body={`Ya le avisamos al viajero. Código ${r.code}.`}>
        {details}
      </Shell>
    );
  }
  if (r.status === "declined") return <Shell tone="ok" title="Listo, avisamos que no hay lugar" body="El viajero ya recibió el aviso por email." />;
  if (r.status !== "pending") {
    return (
      <Shell
        title="Este pedido ya no espera respuesta"
        body={`Estado de ${r.code}: ${isReservationStatus(r.status) ? RESERVATION_LABEL_ES[r.status].toLowerCase() : r.status}.`}
      />
    );
  }

  return (
    <Shell tone="none" title="¿Tenés lugar?" body={`Pedido de mesa en ${restaurant.name}. Código ${r.code}.`}>
      {details}
      <form action={restaurantRespond} className="mt-6 grid gap-3">
        <input type="hidden" name="token" value={token} />
        <SubmitButton variant="primary" size="lg" name="decision" value="confirm" pendingText="Enviando…">
          Sí, confirmo la mesa
        </SubmitButton>
        <SubmitButton variant="outline" size="lg" name="decision" value="decline" pendingText="Enviando…">
          No tengo lugar
        </SubmitButton>
      </form>
    </Shell>
  );
}
