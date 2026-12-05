"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { respondAsProvider } from "@/lib/bookings/provider-response";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  token: z.string().min(10).max(1000),
  decision: z.enum(["confirm", "decline"]),
  reason: z.string().trim().max(500).optional().default(""),
});

export async function providerRespond(formData: FormData) {
  const input = schema.parse({
    token: formData.get("token"),
    decision: formData.get("decision"),
    reason: formData.get("reason") ?? "",
  });
  if (!(await rateLimit("provider", 30, 600))) redirect(`/p/${encodeURIComponent(input.token)}?r=limit`);
  const result = await respondAsProvider(input.token, input.decision, input.reason || undefined);
  redirect(`/p/${encodeURIComponent(input.token)}?r=${result.ok ? input.decision : result.state}`);
}
