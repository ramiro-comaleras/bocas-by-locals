/** Formatos del panel (español, hora de Panamá). */
import { formatDateTimePanama, formatShortDate, formatTime } from "@/lib/time";

export function elapsedSince(iso: string | null, now = new Date()): { minutes: number; label: string } {
  if (!iso) return { minutes: 0, label: "—" };
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return { minutes, label: `${minutes} min` };
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return { minutes, label: `${hours} h ${minutes % 60} min` };
  return { minutes, label: `${Math.floor(hours / 24)} días` };
}

export const shortDate = (date: string) => formatShortDate(date, "es");
export const time = (value: string) => formatTime(value, "es");
export const dateTime = (iso: string | null) => (iso ? formatDateTimePanama(iso, "es") : "—");

const EVENT_LABELS: Record<string, string> = {
  created: "Reserva creada (esperando pago)",
  checkout_created: "Se abrió el pago",
  checkout_failed: "Falló la creación del pago",
  checkout_cancelled: "El viajero volvió sin pagar",
  checkout_cancel_failed: "No se pudo cancelar el pago",
  paid: "Pago recibido",
  payment_pending: "Pago pendiente de acreditación",
  expired: "Vencida sin pago",
  confirmed: "Confirmada",
  declined: "Marcada como no disponible",
  completed: "Realizada",
  refund_requested: "Reembolso pedido",
  refund_failed: "Reembolso rechazado por Stripe",
  refunded: "Reembolsada",
  partial_refund: "Reembolso parcial en Stripe",
  email_sent: "Email enviado",
  email_logged: "Email registrado (sin Resend)",
  email_failed: "Email falló",
  email_skipped: "Email no enviado",
  provider_notified: "Aviso al proveedor",
  whatsapp_sent: "WhatsApp enviado al proveedor",
  whatsapp_failed: "WhatsApp falló",
  overdue_alert: "Alerta: el proveedor no respondió en 2 h",
  internal_note: "Nota interna actualizada",
  payout_marked_paid: "Incluida en una liquidación pagada",
  admin_resend: "Reenvío manual",
  "table:signup": "Se inscribió desde el sitio",
  "table:edited": "Ficha editada",
  "table:published": "Publicado",
  "table:paused": "Pausado",
  "table:rejected": "Rechazado",
  "table:created": "Mesa pedida",
  "table:confirmed": "Mesa confirmada",
  "table:declined": "Sin lugar",
  "table:cancelled": "Cancelada",
  "table:completed": "Realizada",
  "table:no_show": "No vino",
  "table:expired": "Pasó la fecha sin respuesta",
  "table:overdue_alert": "Alerta: el restaurante no respondió en 2 h",
};

const EMAIL_KINDS: Record<string, string> = {
  customer_paid: "viajero · pago recibido",
  customer_confirmed: "viajero · confirmada",
  customer_reminder: "viajero · recordatorio",
  customer_unavailable: "viajero · no disponible / reembolso",
  provider_new_booking: "proveedor · nueva reserva",
  admin_new_booking: "admins · nueva reserva",
  admin_declined: "admins · proveedor rechazó",
  admin_overdue: "admins · sin respuesta 2 h",
  admin_late_payment: "admins · pago tardío",
  table_guest_received: "viajero · pedido enviado",
  table_guest_confirmed: "viajero · mesa confirmada",
  table_guest_declined: "viajero · sin lugar",
  table_guest_cancelled: "viajero · cancelada",
  table_guest_reminder: "viajero · recordatorio",
  table_restaurant_new: "restaurante · pedido de mesa",
  table_restaurant_cancelled: "restaurante · cancelada",
  restaurant_signup: "restaurante · inscripción recibida",
  restaurant_published: "restaurante · publicado",
  admin_restaurant_signup: "admins · restaurante nuevo",
  admin_table_new: "admins · pedido de mesa",
  admin_table_declined: "admins · sin lugar",
  admin_table_overdue: "admins · sin respuesta 2 h",
};

export function eventLabel(type: string, payload: unknown): string {
  const base = EVENT_LABELS[type] ?? EVENT_LABELS[type.replace(/^table:/, "")] ?? type;
  const kind = (payload as { kind?: string } | null)?.kind;
  return kind && EMAIL_KINDS[kind] ? `${base}: ${EMAIL_KINDS[kind]}` : base;
}

export function actorLabel(actor: string): string {
  if (actor === "customer") return "Viajero";
  if (actor === "stripe") return "Stripe";
  if (actor === "restaurant") return "Restaurante";
  if (actor === "cron") return "Tarea programada";
  if (actor === "system") return "Sistema";
  if (actor.startsWith("admin:")) return `Admin (${actor.slice(6)})`;
  if (actor.startsWith("provider")) return actor.startsWith("provider:") ? `Proveedor (${actor.slice(9)})` : "Proveedor";
  return actor;
}
