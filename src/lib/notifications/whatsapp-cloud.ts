import "server-only";
import { serverEnv } from "@/lib/env";

/**
 * Canal opcional: WhatsApp Cloud API (Meta). Si faltan las variables, se salta sin error.
 * La plantilla "nueva reserva" (categoría utilidad, idioma es) debe tener 6 variables en el cuerpo:
 *   {{1}} código · {{2}} experiencia · {{3}} fecha · {{4}} horario · {{5}} personas · {{6}} link para confirmar
 */
export const WHATSAPP_GRAPH_VERSION = process.env.WHATSAPP_GRAPH_VERSION?.trim() || "v27.0";

export function isWhatsAppCloudConfigured(): boolean {
  return !!(serverEnv.whatsappCloudToken() && serverEnv.whatsappPhoneNumberId() && serverEnv.whatsappTemplateNewBooking());
}

export async function sendWhatsAppTemplate(input: { to: string; parameters: string[] }): Promise<{ ok: boolean; skipped?: boolean; id?: string; error?: string }> {
  if (!isWhatsAppCloudConfigured()) return { ok: true, skipped: true };
  const to = input.to.replace(/[^\d]/g, "");
  if (!to) return { ok: false, error: "número vacío" };
  try {
    const response = await fetch(`https://graph.facebook.com/${WHATSAPP_GRAPH_VERSION}/${serverEnv.whatsappPhoneNumberId()}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${serverEnv.whatsappCloudToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: serverEnv.whatsappTemplateNewBooking(),
          language: { code: "es" },
          components: [{ type: "body", parameters: input.parameters.map((text) => ({ type: "text", text: text.slice(0, 900) })) }],
        },
      }),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await response.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
    if (!response.ok) return { ok: false, error: data.error?.message ?? `HTTP ${response.status}` };
    return { ok: true, id: data.messages?.[0]?.id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
