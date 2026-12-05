import "server-only";
import { bookingTokenSecret } from "@/lib/env";
import { verifyProviderToken, type ProviderTokenPayload } from "@/lib/provider-token";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadBookingContext, type BookingContext } from "./context";
import { confirmBooking, declineBooking } from "./service";

export type TokenState =
  | { kind: "invalid" }
  | { kind: "expired" }
  | { kind: "used"; ctx: BookingContext; payload: ProviderTokenPayload }
  | { kind: "not_pending"; ctx: BookingContext; payload: ProviderTokenPayload }
  | { kind: "ready"; ctx: BookingContext; payload: ProviderTokenPayload };

/** Estado del link del proveedor: firma, vencimiento (48 h), uso único y estado de la reserva. */
export async function inspectProviderToken(token: string): Promise<TokenState> {
  const result = verifyProviderToken(decodeURIComponent(token), bookingTokenSecret());
  if (!result.ok) return { kind: result.reason === "expired" ? "expired" : "invalid" };
  const ctx = await loadBookingContext(result.payload.b);
  if (!ctx) return { kind: "invalid" };
  const { data: used } = await createAdminClient().from("used_provider_tokens").select("jti").eq("jti", result.payload.jti).maybeSingle();
  if (used) return { kind: "used", ctx, payload: result.payload };
  if (ctx.booking.status !== "paid_pending_confirmation") return { kind: "not_pending", ctx, payload: result.payload };
  return { kind: "ready", ctx, payload: result.payload };
}

export type ProviderDecision = "confirm" | "decline";

/**
 * Registra la respuesta del proveedor. El token se "quema" primero (insert con clave única):
 * si dos clics llegan a la vez, solo uno pasa.
 */
export async function respondAsProvider(token: string, decision: ProviderDecision, reason?: string) {
  const state = await inspectProviderToken(token);
  if (state.kind !== "ready") return { ok: false as const, state: state.kind };
  const { error } = await createAdminClient()
    .from("used_provider_tokens")
    .insert({ jti: state.payload.jti, booking_id: state.ctx.booking.id, action: decision });
  if (error) return { ok: false as const, state: "used" as const };

  const actor = `provider:${state.ctx.provider.name}`.slice(0, 120);
  const result = decision === "confirm" ? await confirmBooking(state.ctx.booking.id, actor) : await declineBooking(state.ctx.booking.id, actor, reason);
  return { ok: result.changed, state: result.changed ? ("done" as const) : ("not_pending" as const) };
}
