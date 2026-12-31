import { actorLabel, dateTime, eventLabel } from "@/lib/admin/format";
import type { Tables } from "@/lib/supabase/database.types";

/** Historial de un restaurante o de una reserva de mesa (restaurant_events). */
export function EventHistory({ events }: { events: Tables<"restaurant_events">[] }) {
  return (
    <ol className="space-y-3">
      {events.map((event) => {
        const payload = event.payload as Record<string, unknown>;
        const detail = [payload.text, payload.error, payload.reason].find((value) => typeof value === "string") as string | undefined;
        return (
          <li key={event.id} className="rounded-xl bg-arena-50 p-3">
            <p className="text-sm font-semibold">{eventLabel(`table:${event.type}`, payload)}</p>
            <p className="text-xs text-mar/75">
              {dateTime(event.created_at)} · {actorLabel(event.actor)}
              {typeof payload.subject === "string" ? ` · ${payload.subject}` : ""}
            </p>
            {detail ? (
              <details className="mt-1">
                <summary className="cursor-pointer text-xs font-semibold text-palmera">Ver detalle</summary>
                <pre tabIndex={0} className="mt-2 max-h-72 overflow-auto rounded-lg bg-white p-2 text-xs whitespace-pre-wrap">
                  {detail}
                </pre>
              </details>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
