"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { bookingTokenSecret } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { confirmReservation, declineReservation } from "@/lib/restaurants/service";
import { verifyReservationToken } from "@/lib/restaurants/token";

const schema = z.object({
  token: z.string().min(10).max(600),
  decision: z.enum(["confirm", "decline"]),
});

/** Respuesta del restaurante. La transición condicional garantiza que solo cuente la primera. */
export async function restaurantRespond(formData: FormData) {
  const { token, decision } = schema.parse({ token: formData.get("token"), decision: formData.get("decision") });
  const result = verifyReservationToken(token, "restaurant", bookingTokenSecret());
  if (result.ok) {
    if (!(await rateLimit("table-respond", 60, 600))) redirect(`/r/${token}?limit=1`);
    await (decision === "confirm" ? confirmReservation : declineReservation)(result.id, "restaurant");
  }
  redirect(`/r/${token}`);
}
