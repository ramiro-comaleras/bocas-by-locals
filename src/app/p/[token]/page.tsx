import { CalendarDays, CheckCircle2, Clock, Phone, Users, XCircle } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { buttonClasses } from "@/components/ui/button";
import { STATUS_LABEL_ES, isBookingStatus } from "@/lib/booking-status";
import { inspectProviderToken } from "@/lib/bookings/provider-response";
import { isSupabaseConfigured } from "@/lib/supabase/admin";
import { formatMoney } from "@/lib/pricing";
import { formatLongDate, formatTime } from "@/lib/time";
import { providerRespond } from "./actions";

export const dynamic = "force-dynamic";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-lg px-5 py-10">
      <Logo />
      <div className="mt-8">{children}</div>
    </main>
  );
}

function Message({ tone, title, body }: { tone: "ok" | "warn"; title: string; body?: string }) {
  return (
    <div className="rounded-card bg-white p-6 shadow-card">
      {tone === "ok" ? (
        <CheckCircle2 aria-hidden="true" className="h-12 w-12 text-palmera" />
      ) : (
        <XCircle aria-hidden="true" className="h-12 w-12 text-terracota" />
      )}
      <h1 className="mt-3 text-2xl">{title}</h1>
      {body ? <p className="mt-2 text-mar/85">{body}</p> : null}
    </div>
  );
}

/**
 * Página que abre el proveedor desde el email. GET solo muestra (los escáneres de links
 * no confirman nada); confirmar o rechazar requiere tocar un botón (POST).
 */
export default async function ProviderPage({ params, searchParams }: PageProps<"/p/[token]">) {
  const { token } = await params;
  const { r } = await searchParams;
  if (!isSupabaseConfigured()) return <Shell><Message tone="warn" title="El sistema no está configurado." /></Shell>;

  if (r === "confirm") {
    return (
      <Shell>
        <Message tone="ok" title="¡Gracias! Reserva confirmada." body="Ya le avisamos al viajero por email. Te esperamos con todo listo." />
      </Shell>
    );
  }
  if (r === "decline") {
    return (
      <Shell>
        <Message tone="ok" title="Listo, avisamos que no podés." body="El equipo de Bocas by Locals se encarga de hablar con el viajero. Gracias por avisar rápido." />
      </Shell>
    );
  }
  if (r === "limit") return <Shell><Message tone="warn" title="Demasiados intentos. Probá en unos minutos." /></Shell>;

  const state = await inspectProviderToken(token);
  if (state.kind === "invalid") {
    return <Shell><Message tone="warn" title="Este link no es válido." body="Escribile al equipo de Bocas by Locals por WhatsApp." /></Shell>;
  }
  if (state.kind === "expired") {
    return <Shell><Message tone="warn" title="Este link venció (48 horas)." body="Escribile al equipo de Bocas by Locals por WhatsApp para confirmar." /></Shell>;
  }

  const { booking, experience, provider } = state.ctx;
  if (state.kind === "used" || state.kind === "not_pending") {
    const status = isBookingStatus(booking.status) ? STATUS_LABEL_ES[booking.status] : booking.status;
    return (
      <Shell>
        <Message
          tone={booking.status === "confirmed" || booking.status === "completed" ? "ok" : "warn"}
          title={state.kind === "used" ? "Este link ya se usó." : "Esta reserva ya no espera respuesta."}
          body={`Estado actual de ${booking.code}: ${status}.`}
        />
      </Shell>
    );
  }

  const suggested = state.payload.a;
  return (
    <Shell>
      <div className="rounded-card bg-white p-6 shadow-card">
        <p className="text-sm font-semibold tracking-wide text-terracota uppercase">Reserva {booking.code} · ya pagada</p>
        <h1 className="mt-1 text-2xl">{experience.title_es}</h1>
        <p className="mt-1 text-mar/80">Hola {provider.contact_name || provider.name}, ¿podés hacer esta reserva?</p>
        <ul className="mt-5 space-y-2.5">
          <li className="flex items-center gap-3">
            <CalendarDays aria-hidden="true" className="h-5 w-5 text-palmera" />
            <span >{formatLongDate(booking.date, "es")}</span>
          </li>
          <li className="flex items-center gap-3">
            <Clock aria-hidden="true" className="h-5 w-5 text-palmera" />
            {formatTime(booking.start_time, "es")}
          </li>
          <li className="flex items-center gap-3">
            <Users aria-hidden="true" className="h-5 w-5 text-palmera" />
            {booking.people} {booking.people === 1 ? "persona" : "personas"}
          </li>
          <li className="flex items-center gap-3">
            <Phone aria-hidden="true" className="h-5 w-5 text-palmera" />
            {booking.customer_name} · {booking.customer_whatsapp}
          </li>
        </ul>
        {booking.staying_at ? <p className="mt-3 text-sm"><strong>Se aloja en:</strong> {booking.staying_at}</p> : null}
        {booking.notes ? <p className="mt-1 text-sm"><strong>Notas:</strong> {booking.notes}</p> : null}
        <p className="mt-4 rounded-2xl bg-arena-50 p-3 text-sm">
          A cobrar por vos: <strong>{formatMoney(booking.provider_amount_cents, "es")}</strong>
        </p>
      </div>

      <form action={providerRespond} className="mt-6 space-y-3">
        <input type="hidden" name="token" value={token} />
        <button
          type="submit"
          name="decision"
          value="confirm"
          className={buttonClasses(suggested === "confirm" ? "primary" : "outline", "lg", "w-full")}
        >
          <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
          Confirmo
        </button>
        <details className="rounded-card bg-white p-4 shadow-card" open={suggested === "decline"}>
          <summary className="tap flex cursor-pointer items-center font-semibold">No puedo hacerla</summary>
          <label htmlFor="reason" className="mt-3 block text-sm font-semibold">
            Motivo (opcional)
          </label>
          <textarea id="reason" name="reason" rows={2} maxLength={500} className="mt-1 w-full rounded-2xl border border-mar/25 px-4 py-3" />
          <button type="submit" name="decision" value="decline" className={buttonClasses("danger", "lg", "mt-3 w-full")}>
            <XCircle aria-hidden="true" className="h-5 w-5" />
            No puedo
          </button>
        </details>
      </form>
    </Shell>
  );
}
