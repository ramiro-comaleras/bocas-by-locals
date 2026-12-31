"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { bookingTokenSecret } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { cancelReservation } from "@/lib/restaurants/service";
import { verifyReservationToken } from "@/lib/restaurants/token";

const schema = z.object({ token: z.string().min(10).max(600), locale: z.enum(["en", "es"]) });

/** El viajero cancela desde su link personal. Si la reserva ya no se puede cancelar, solo se muestra su estado. */
export async function guestCancel(formData: FormData) {
  const { token, locale } = schema.parse(Object.fromEntries(formData));
  const result = verifyReservationToken(token, "guest", bookingTokenSecret());
  if (result.ok && (await rateLimit("table-cancel", 20, 600))) await cancelReservation(result.id, "customer");
  redirect(`/${locale}/reservation/${token}`);
}
