import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { z } from "zod";
import { ConfirmSubmit, SubmitButton } from "@/components/admin/buttons";
import { EventHistory } from "@/components/admin/event-history";
import { Card, Flash, PageTitle, StatusBadge } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/site/whatsapp";
import { buttonClasses } from "@/components/ui/button";
import { dateTime, time } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/auth";
import { loadReservation } from "@/lib/restaurants/context";
import { restaurantWhatsAppLink } from "@/lib/restaurants/notifications";
import { RESERVATION_LABEL_ES, type ReservationStatus } from "@/lib/restaurants/status";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatLongDate, panamaToUtc } from "@/lib/time";
import { updateTable } from "./actions";

export const metadata: Metadata = { title: "Reserva de mesa" };

function ActionForm({ id, action, children }: { id: string; action: string; children: ReactNode }) {
  return (
    <form action={updateTable}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      {children}
    </form>
  );
}

export default async function TableAdminPage({ params, searchParams }: PageProps<"/admin/mesas/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { ok, error } = await searchParams;
  const ctx = z.string().uuid().safeParse(id).success ? await loadReservation(id) : null;
  if (!ctx) notFound();
  const { reservation: r, restaurant } = ctx;
  const { data: events } = await createAdminClient().from("restaurant_events").select("*").eq("reservation_id", id).order("created_at", { ascending: false });
  const status = r.status as ReservationStatus;
  const started = panamaToUtc(r.date, r.time) <= new Date();
  const rows: [string, ReactNode][] = [
    ["Restaurante", <Link key="r" href={`/admin/restaurantes/${restaurant.id}`} className="underline underline-offset-4">{restaurant.name}</Link>],
    ["Cuándo", `${formatLongDate(r.date, "es")}, ${time(r.time)}`],
    ["Personas", r.people],
    ["Viajero", r.customer_name],
    ["WhatsApp", <a key="w" href={`https://wa.me/${r.customer_whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{r.customer_whatsapp}</a>],
    ["Email", r.customer_email],
    ["Idioma", r.customer_locale === "es" ? "Español" : "Inglés"],
    ["Notas", r.notes ?? "—"],
    ["Origen", r.source_ref ?? "—"],
    ["Pedida", dateTime(r.created_at)],
  ];

  return (
    <>
      <Link href="/admin/mesas" className="tap -ml-2 mb-2 inline-flex items-center gap-2 rounded-lg px-2 text-sm font-semibold text-mar/75 hover:text-mar">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Mesas
      </Link>
      <PageTitle title={r.code} description={<StatusBadge status={`table_${status}`} label={RESERVATION_LABEL_ES[status]} />} />
      <Flash ok={ok} error={error} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card title="Reserva">
            <dl className="divide-y divide-mar/10">
              {rows.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 py-2.5">
                  <dt className="text-sm text-mar/75">{label}</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card title="Historial">
            <EventHistory events={events ?? []} />
          </Card>
        </div>
        <Card title="Acciones" className="h-fit">
          <div className="grid gap-3">
            {status === "pending" ? (
              <>
                <ActionForm id={id} action="confirm">
                  <SubmitButton variant="primary" className="w-full">Confirmar por el restaurante</SubmitButton>
                </ActionForm>
                <ActionForm id={id} action="decline">
                  <ConfirmSubmit variant="outline" className="w-full" title="¿Marcar sin lugar?" description="Al viajero le llega un email diciendo que no había lugar. No se puede deshacer.">
                    No hay lugar
                  </ConfirmSubmit>
                </ActionForm>
              </>
            ) : null}
            {(status === "confirmed" && started) || status === "completed" ? (
              <ActionForm id={id} action="no_show">
                <SubmitButton variant="outline" className="w-full">No vino</SubmitButton>
              </ActionForm>
            ) : null}
            {(status === "confirmed" && started) || status === "no_show" ? (
              <ActionForm id={id} action="completed">
                <SubmitButton variant="outline" className="w-full">Sí vino</SubmitButton>
              </ActionForm>
            ) : null}
            {status === "pending" || status === "confirmed" ? (
              <ActionForm id={id} action="cancel">
                <ConfirmSubmit variant="ghost" className="w-full" title="¿Cancelar la reserva?" description="Les avisamos por email al viajero y al restaurante. No se puede deshacer." confirmText="Sí, cancelar">
                  Cancelar la reserva
                </ConfirmSubmit>
              </ActionForm>
            ) : null}
            <a href={restaurantWhatsAppLink(ctx)} target="_blank" rel="noopener noreferrer" className={buttonClasses("dark", "md", "w-full")}>
              <WhatsAppIcon className="h-5 w-5" />
              Escribirle al restaurante
            </a>
          </div>
        </Card>
      </div>
    </>
  );
}
