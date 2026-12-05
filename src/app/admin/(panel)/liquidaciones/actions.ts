"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isIsoDate } from "@/lib/time";

const payoutSchema = z.object({
  provider_id: z.string().uuid(),
  from: z.string().refine(isIsoDate),
  to: z.string().refine(isIsoDate),
  booking_ids: z.array(z.string().uuid()).min(1).max(500),
  reference: z.string().trim().max(200).optional().default(""),
  notes: z.string().trim().max(1000).optional().default(""),
});

const ERRORS: Record<string, string> = {
  NOTHING_TO_PAY: "No hay reservas pendientes de liquidar para ese proveedor en el período.",
  BOOKINGS_CHANGED: "Las reservas cambiaron mientras mirabas la página (alguna se reembolsó o ya se liquidó). Revisá y volvé a intentar.",
};

/** Registra el pago a un proveedor y marca sus reservas como liquidadas (todo en una transacción SQL). */
export async function markPayoutPaid(formData: FormData) {
  const { actor } = await requireAdmin();
  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "");
  const back: (params: Record<string, string>) => never = (params) =>
    redirect(`/admin/liquidaciones?${new URLSearchParams({ ...(isIsoDate(from) && isIsoDate(to) ? { from, to } : {}), ...params })}`);

  const parsed = payoutSchema.safeParse({
    provider_id: formData.get("provider_id"),
    from,
    to,
    booking_ids: formData.getAll("booking_ids").map(String),
    reference: formData.get("reference") ?? "",
    notes: formData.get("notes") ?? "",
  });
  if (!parsed.success) back({ error: "Datos inválidos. Volvé a cargar la página." });
  const input = parsed.data;

  const { error } = await createAdminClient().rpc("mark_payout_paid", {
    p_provider_id: input.provider_id,
    p_period_start: input.from,
    p_period_end: input.to,
    p_booking_ids: input.booking_ids,
    p_reference: input.reference,
    p_notes: input.notes,
    p_actor: actor,
  });
  if (error) {
    const code = /BBL:([A-Z_]+)/.exec(error.message)?.[1] ?? "";
    back({ error: ERRORS[code] ?? `No se pudo registrar el pago: ${error.message}` });
  }
  revalidatePath("/admin/liquidaciones");
  back({ ok: "Pago registrado. Las reservas quedaron marcadas como liquidadas." });
}
