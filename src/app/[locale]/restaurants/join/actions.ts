"use server";

import { randomBytes } from "node:crypto";
import { slugify } from "@/lib/admin/experience-schema";
import { rateLimit } from "@/lib/rate-limit";
import { logRestaurantEvent } from "@/lib/restaurants/events";
import { notifyRestaurantSignup } from "@/lib/restaurants/notifications";
import { fieldErrorsOf, parseJsonField, restaurantSignupSchema } from "@/lib/restaurants/validation";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";

export type JoinState =
  | { status: "idle" }
  | { status: "done" }
  | {
      status: "error";
      formError?: "RATE_LIMITED" | "UNAVAILABLE" | "generic";
      fieldErrors: Record<string, string>;
      values: Record<string, string>;
    };

/** Inscripción gratuita. El restaurante queda "por revisar": no se ve en el sitio hasta que una admin lo publica. */
export async function signUpRestaurant(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const values = Object.fromEntries([...formData].filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  const fail = (formError?: "RATE_LIMITED" | "UNAVAILABLE" | "generic", fieldErrors: Record<string, string> = {}): JoinState => ({
    status: "error",
    formError,
    fieldErrors,
    values,
  });

  if (values.website) return fail("generic");
  const parsed = restaurantSignupSchema.safeParse({ ...values, hours: parseJsonField(formData.get("hours")) });
  if (!parsed.success) return fail(undefined, fieldErrorsOf(parsed.error));
  if (!isSupabaseConfigured()) return fail("UNAVAILABLE");
  if (!(await rateLimit("restaurant-signup", 5, 3600))) return fail("RATE_LIMITED");

  const { locale, description, ...input } = parsed.data;
  const base = slugify(input.name).slice(0, 100) || "restaurante";
  const row = {
    name: input.name,
    cuisine: input.cuisine,
    zone: input.zone,
    address: input.address,
    instagram: input.instagram || null,
    contact_name: input.contact_name,
    whatsapp: input.whatsapp,
    email: input.email,
    hours: input.hours,
    seats_per_slot: input.seats_per_slot,
    max_party: input.max_party,
    [locale === "es" ? "description_es" : "description_en"]: description,
    terms_accepted_at: new Date().toISOString(),
  };
  const supabase = createAdminClient();
  let result = await supabase.from("restaurants").insert({ ...row, slug: base }).select("*").single();
  // Slug repetido (23505) o reservado (23514, "join"): se le agrega un sufijo.
  if (result.error && ["23505", "23514"].includes(result.error.code)) {
    result = await supabase.from("restaurants").insert({ ...row, slug: `${base}-${randomBytes(2).toString("hex")}` }).select("*").single();
  }
  if (result.error || !result.data) {
    console.error("[restaurants] signup", result.error?.message);
    return fail("generic");
  }
  await logRestaurantEvent({ restaurantId: result.data.id }, "signup", { locale }, "restaurant");
  await notifyRestaurantSignup(result.data);
  return { status: "done" };
}
