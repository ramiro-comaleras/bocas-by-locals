import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmSubmit, SubmitButton } from "@/components/admin/buttons";
import { Card, Flash, inputClass, labelClass, PageTitle, StatusBadge } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/site/whatsapp";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/auth";
import { actorLabel, dateTime, eventLabel, shortDate, time } from "@/lib/admin/format";
import { getBookingDetail } from "@/lib/admin/queries";
import { REFUNDABLE_STATUSES, type BookingStatus } from "@/lib/booking-status";
import { providerWhatsAppLink } from "@/lib/notifications";
import { formatMoney } from "@/lib/pricing";
import { formatLongDate } from "@/lib/time";
import { adminConfirm, adminDecline, adminRefund, adminResend, adminSaveNotes } from "./actions";

export const metadata: Metadata = { title: "Reserva" };

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[150px_1fr] gap-3 py-2 text-sm">
      <dt className="font-semibold text-mar/70">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export default async function BookingDetailPage({ params, searchParams }: PageProps<"/admin/reservas/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { ok, error } = await searchParams;
  const detail = await getBookingDetail(id);
  if (!detail || !detail.experience || !detail.provider) notFound();
  const { booking, experience, provider, events, payout } = detail;
  const status = booking.status as BookingStatus;
  const pending = status === "paid_pending_confirmation";
  const refundable = REFUNDABLE_STATUSES.includes(status) && !!booking.stripe_payment_intent_id;
  const waLink = providerWhatsAppLink({ booking, experience, provider }, pending);

  return (
    <>
      <Link href="/admin/reservas" className="tap -ml-2 mb-2 inline-flex items-center gap-2 rounded-lg px-2 text-sm font-semibold text-mar/75 hover:text-mar">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Reservas
      </Link>
      <PageTitle
        title={`Reserva ${booking.code}`}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <StatusBadge status={booking.status} /> Creada {dateTime(booking.created_at)}
          </span>
        }
      />
      <Flash ok={ok} error={error} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card title="Detalle">
            <dl className="divide-y divide-mar/10">
              <Row label="Experiencia">
                <Link href={`/admin/experiencias/${experience.id}`} className="font-semibold underline-offset-4 hover:underline">
                  {experience.title_es}
                </Link>
              </Row>
              <Row label="Fecha y hora">
                {formatLongDate(booking.date, "es")} · {time(booking.start_time)}
              </Row>
              <Row label="Personas">{booking.people}</Row>
              <Row label="Total">{formatMoney(booking.total_cents, "es")}</Row>
              <Row label="Comisión">
                {formatMoney(booking.commission_cents, "es")} ({booking.commission_pct}%)
              </Row>
              <Row label="Para el proveedor">{formatMoney(booking.provider_amount_cents, "es")}</Row>
              <Row label="Proveedor">
                {provider.name}
                {provider.whatsapp ? ` · ${provider.whatsapp}` : ""}
                {provider.email ? ` · ${provider.email}` : ""}
              </Row>
              <Row label="Origen">{booking.source_ref ?? "—"}</Row>
              <Row label="Liquidación">{payout ? `Pagada ${dateTime(payout.paid_at)}${payout.reference ? ` · ${payout.reference}` : ""}` : "Pendiente"}</Row>
            </dl>
          </Card>

          <Card title="Viajero">
            <dl className="divide-y divide-mar/10">
              <Row label="Nombre">{booking.customer_name}</Row>
              <Row label="Email">
                <a href={`mailto:${booking.customer_email}`} className="underline-offset-4 hover:underline">
                  {booking.customer_email}
                </a>
              </Row>
              <Row label="WhatsApp">
                <a href={`https://wa.me/${booking.customer_whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                  {booking.customer_whatsapp}
                </a>
              </Row>
              <Row label="Idioma">{booking.customer_locale === "es" ? "Español" : "Inglés"}</Row>
              <Row label="Se aloja en">{booking.staying_at ?? "—"}</Row>
              <Row label="Notas">{booking.notes ?? "—"}</Row>
            </dl>
          </Card>

          <Card title="Pago y tiempos">
            <dl className="divide-y divide-mar/10">
              <Row label="Pagada">{dateTime(booking.paid_at)}</Row>
              <Row label="Proveedor avisado">{dateTime(booking.provider_notified_at)}</Row>
              <Row label="Confirmada">{dateTime(booking.confirmed_at)}</Row>
              <Row label="No disponible">{dateTime(booking.declined_at)}</Row>
              <Row label="Reembolsada">{dateTime(booking.refunded_at)}</Row>
              <Row label="Recordatorio">{dateTime(booking.reminder_sent_at)}</Row>
              <Row label="Stripe">
                {booking.stripe_payment_intent_id ? (
                  booking.stripe_payment_intent_id.startsWith("pi_") ? (
                    <a
                      href={`https://dashboard.stripe.com/test/payments/${booking.stripe_payment_intent_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
                    >
                      {booking.stripe_payment_intent_id} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    `${booking.stripe_payment_intent_id} (simulado)`
                  )
                ) : (
                  "—"
                )}
              </Row>
            </dl>
          </Card>

          <Card title="Historial">
            <ol className="space-y-3">
              {events.map((event) => {
                const payload = event.payload as Record<string, unknown>;
                return (
                  <li key={event.id} className="rounded-xl bg-arena-50 p-3">
                    <p className="text-sm font-semibold">{eventLabel(event.type, payload)}</p>
                    <p className="text-xs text-mar/70">
                      {dateTime(event.created_at)} · {actorLabel(event.actor)}
                      {typeof payload.subject === "string" ? ` · ${payload.subject}` : ""}
                    </p>
                    {typeof payload.text === "string" || payload.error || payload.reason || payload.channels ? (
                      <details className="mt-1">
                        <summary className="cursor-pointer text-xs font-semibold text-palmera">Ver detalle</summary>
                        <pre tabIndex={0} className="mt-2 max-h-72 overflow-auto rounded-lg bg-white p-2 text-xs whitespace-pre-wrap">
                          {typeof payload.text === "string" ? payload.text : JSON.stringify(payload, null, 2)}
                        </pre>
                      </details>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Acciones">
            <div className="space-y-3">
              {pending ? (
                <>
                  <form action={adminConfirm}>
                    <input type="hidden" name="id" value={booking.id} />
                    <SubmitButton variant="primary" className="w-full" pendingText="Confirmando…">
                      Confirmar en nombre del proveedor
                    </SubmitButton>
                  </form>
                  <form action={adminDecline} className="space-y-2">
                    <input type="hidden" name="id" value={booking.id} />
                    <label className="block">
                      <span className={labelClass}>Motivo (opcional)</span>
                      <input name="reason" maxLength={500} className={inputClass} />
                    </label>
                    <ConfirmSubmit
                      variant="outline"
                      className="w-full"
                      title="¿Marcar como no disponible?"
                      description="La reserva queda como 'No disponible' y se alerta a las admins. El viajero todavía no recibe nada: ofrecele otra opción o devolvé el dinero."
                      confirmText="Marcar no disponible"
                    >
                      Marcar “no disponible”
                    </ConfirmSubmit>
                  </form>
                </>
              ) : null}

              {refundable ? (
                <form action={adminRefund} className="space-y-2">
                  <input type="hidden" name="id" value={booking.id} />
                  <label className="block">
                    <span className={labelClass}>Nota del reembolso (opcional)</span>
                    <input name="note" maxLength={400} className={inputClass} />
                  </label>
                  <ConfirmSubmit
                    className="w-full"
                    title="¿Cancelar y devolver el dinero?"
                    description={
                      <>
                        Se devuelve <strong>{formatMoney(booking.total_cents, "es")}</strong> completo con Stripe y se le avisa al viajero por email. No se puede deshacer.
                      </>
                    }
                    confirmText="Sí, devolver"
                  >
                    Cancelar y devolver
                  </ConfirmSubmit>
                </form>
              ) : null}

              {waLink ? (
                <a href={waLink} target="_blank" rel="noopener noreferrer" className={buttonClasses("outline", "md", "w-full")}>
                  <WhatsAppIcon className="h-5 w-5" />
                  Avisar por WhatsApp
                </a>
              ) : (
                <p className="text-sm text-mar/70">El proveedor no tiene WhatsApp cargado.</p>
              )}

              <form action={adminResend} className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
                <input type="hidden" name="id" value={booking.id} />
                <SubmitButton variant="ghost" name="target" value="customer" className="w-full ring-1 ring-mar/15" pendingText="Enviando…">
                  Reenviar email al viajero
                </SubmitButton>
                {pending ? (
                  <SubmitButton variant="ghost" name="target" value="provider" className="w-full ring-1 ring-mar/15" pendingText="Enviando…">
                    Reenviar aviso al proveedor
                  </SubmitButton>
                ) : null}
              </form>
            </div>
          </Card>

          <Card title="Notas internas">
            <form action={adminSaveNotes} className="space-y-3">
              <input type="hidden" name="id" value={booking.id} />
              <label htmlFor="internal_notes" className="sr-only">
                Notas internas
              </label>
              <textarea
                id="internal_notes"
                name="internal_notes"
                rows={5}
                defaultValue={booking.internal_notes ?? ""}
                className={inputClass}
                placeholder="Solo las ve el equipo."
              />
              <SubmitButton>Guardar notas</SubmitButton>
            </form>
          </Card>

          <p className="text-xs text-mar/75">Fecha de la experiencia: {shortDate(booking.date)}</p>
        </div>
      </div>
    </>
  );
}
