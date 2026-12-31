"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { cancelReservation, confirmReservation, declineReservation, setAttendance } from "@/lib/restaurants/service";

const schema = z.object({ id: z.string().uuid(), action: z.enum(["confirm", "decline", "cancel", "no_show", "completed"]) });

const DONE = {
  confirm: "Mesa confirmada. Le avisamos al viajero por email.",
  decline: "Marcada sin lugar. Le avisamos al viajero por email.",
  cancel: "Reserva cancelada. Les avisamos al viajero y al restaurante.",
  no_show: "Marcada como que no vino.",
  completed: "Marcada como realizada.",
};

export async function updateTable(formData: FormData) {
  const { actor } = await requireAdmin();
  const { id, action } = schema.parse({ id: formData.get("id"), action: formData.get("action") });
  const changed = await {
    confirm: () => confirmReservation(id, actor),
    decline: () => declineReservation(id, actor),
    cancel: () => cancelReservation(id, actor),
    no_show: () => setAttendance(id, "no_show", actor),
    completed: () => setAttendance(id, "completed", actor),
  }[action]();
  revalidatePath(`/admin/mesas/${id}`);
  const params = new URLSearchParams(changed ? { ok: DONE[action] } : { error: "La reserva ya había cambiado de estado." });
  redirect(`/admin/mesas/${id}?${params}`);
}
