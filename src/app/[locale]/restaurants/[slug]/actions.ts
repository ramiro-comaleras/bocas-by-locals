"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { rateLimit } from "@/lib/rate-limit";
import { guestToken, loadReservation } from "@/lib/restaurants/context";
import { alertAdminsTable, notifyGuest, notifyRestaurantNew } from "@/lib/restaurants/notifications";
import { getPublishedRestaurant } from "@/lib/restaurants/queries";
import { fieldErrorsOf, tableErrorFromMessage, tableReservationSchema, type TableErrorCode } from "@/lib/restaurants/validation";
import { REF_COOKIE, sanitizeRef } from "@/lib/source-ref";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";

export type TableFormState =
  | { status: "idle" }
  | { status: "error"; formError?: TableErrorCode | "selection"; fieldErrors: Record<string, string>; values: Record<string, string> };

const EDITABLE = ["name", "email", "whatsapp", "notes"];

/** Pedido de mesa: valida, reserva el lugar en la base (con bloqueo) y le avisa al restaurante. */
export async function reserveTable(_prev: TableFormState, formData: FormData): Promise<TableFormState> {
  const raw = Object.fromEntries([...formData].filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  const values = Object.fromEntries(EDITABLE.map((key) => [key, raw[key] ?? ""]));
  const fail = (formError?: TableErrorCode | "selection", fieldErrors: Record<string, string> = {}): TableFormState => ({
    status: "error",
    formError,
    fieldErrors,
    values,
  });

  // Campo trampa: un bot lo completa. No damos pistas.
  if (raw.website) return fail("generic");
  const parsed = tableReservationSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors = fieldErrorsOf(parsed.error);
    return fail(fieldErrors.date || fieldErrors.time ? "selection" : undefined, fieldErrors);
  }
  const input = parsed.data;
  if (!isSupabaseConfigured()) return fail("UNAVAILABLE");
  if (!(await rateLimit("table", 10, 600))) return fail("RATE_LIMITED");
  const restaurant = await getPublishedRestaurant(input.slug);
  if (!restaurant) return fail("RESTAURANT_NOT_AVAILABLE");

  const { data, error } = await createAdminClient().rpc("create_table_reservation", {
    p_restaurant_id: restaurant.id,
    p_date: input.date,
    p_time: input.time,
    p_people: input.people,
    p_customer_name: input.name,
    p_customer_email: input.email,
    p_customer_whatsapp: input.whatsapp,
    p_customer_locale: input.locale,
    p_notes: input.notes || undefined,
    p_source_ref: sanitizeRef((await cookies()).get(REF_COOKIE)?.value) ?? undefined,
  });
  if (error || !data) {
    const code = tableErrorFromMessage(error?.message);
    if (code === "generic") console.error("[tables] create_table_reservation", error?.message);
    return fail(code);
  }

  const ctx = await loadReservation(data.id);
  if (ctx) {
    await notifyRestaurantNew(ctx, "customer");
    await notifyGuest(ctx, "received", "customer");
    await alertAdminsTable(ctx, "new", "customer");
  }
  redirect(`/${input.locale}/reservation/${guestToken(data)}`);
}
