"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { loadBookingContext } from "@/lib/bookings/context";
import { logBookingEvent } from "@/lib/bookings/events";
import { confirmBooking, declineBooking, refundBooking, RefundError } from "@/lib/bookings/service";
import {
  notifyCustomerConfirmed,
  notifyCustomerPaid,
  notifyCustomerReminder,
  notifyCustomerUnavailable,
  notifyProvider,
} from "@/lib/notifications";
import { createAdminClient } from "@/lib/supabase/admin";

const idSchema = z.string().uuid();

function back(id: string, params: Record<string, string>): never {
  revalidatePath(`/admin/reservas/${id}`);
  redirect(`/admin/reservas/${id}?${new URLSearchParams(params)}`);
}

function bookingId(formData: FormData) {
  return idSchema.parse(formData.get("id"));
}

export async function adminConfirm(formData: FormData) {
  const { actor } = await requireAdmin();
  const id = bookingId(formData);
  const result = await confirmBooking(id, actor);
  back(id, result.changed ? { ok: "Reserva confirmada. Le avisamos al viajero por email." } : { error: "La reserva ya no estaba pendiente de confirmación." });
}

export async function adminDecline(formData: FormData) {
  const { actor } = await requireAdmin();
  const id = bookingId(formData);
  const reason = z.string().max(500).parse(formData.get("reason") ?? "");
  const result = await declineBooking(id, actor, reason || undefined);
  back(id, result.changed ? { ok: "Marcada como no disponible. Ofrecé otra opción o devolvé el dinero." } : { error: "La reserva ya no estaba pendiente de confirmación." });
}

export async function adminRefund(formData: FormData) {
  const { actor } = await requireAdmin();
  const id = bookingId(formData);
  const note = z.string().max(400).parse(formData.get("note") ?? "");
  try {
    const result = await refundBooking(id, actor, note || undefined);
    back(id, result.changed ? { ok: "Reembolso hecho en Stripe. Le avisamos al viajero." } : { error: "La reserva ya estaba reembolsada." });
  } catch (error) {
    if (error instanceof RefundError) back(id, { error: error.message });
    throw error;
  }
}

const resendSchema = z.enum(["customer", "provider"]);

export async function adminResend(formData: FormData) {
  const { actor } = await requireAdmin();
  const id = bookingId(formData);
  const target = resendSchema.parse(formData.get("target"));
  const ctx = await loadBookingContext(id);
  if (!ctx) back(id, { error: "No se encontró la reserva." });
  await logBookingEvent(id, "admin_resend", { target }, actor);
  if (target === "provider") {
    if (ctx.booking.status !== "paid_pending_confirmation") back(id, { error: "Solo se reenvía al proveedor mientras espera confirmación." });
    const result = await notifyProvider(ctx, actor);
    back(id, result.delivered ? { ok: "Aviso reenviado al proveedor (links nuevos)." } : { error: "No se pudo avisar al proveedor: revisá su email." });
  }
  const status = ctx.booking.status;
  if (status === "paid_pending_confirmation") await notifyCustomerPaid(ctx, actor);
  else if (status === "confirmed") await notifyCustomerConfirmed(ctx, actor);
  else if (status === "completed") await notifyCustomerReminder(ctx, actor);
  else if (status === "refunded" || status === "declined") await notifyCustomerUnavailable(ctx, actor);
  else back(id, { error: "En este estado no hay email para el viajero." });
  back(id, { ok: "Email reenviado al viajero." });
}

export async function adminSaveNotes(formData: FormData) {
  const { actor } = await requireAdmin();
  const id = bookingId(formData);
  const notes = z.string().max(5000).parse(formData.get("internal_notes") ?? "");
  const { error } = await createAdminClient().from("bookings").update({ internal_notes: notes || null }).eq("id", id);
  if (error) back(id, { error: `No se pudo guardar: ${error.message}` });
  await logBookingEvent(id, "internal_note", { length: notes.length }, actor);
  back(id, { ok: "Notas guardadas." });
}
