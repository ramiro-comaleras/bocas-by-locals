import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";
import { STATUS_LABEL_ES, isBookingStatus } from "@/lib/booking-status";

export const inputClass =
  "mt-1 block w-full rounded-xl border border-mar/25 bg-white px-3.5 py-2.5 text-[0.95rem] text-mar placeholder:text-mar/40 focus:border-mar aria-[invalid=true]:border-error";
export const labelClass = "text-sm font-semibold text-mar";
export const hintClass = "mt-1 text-xs text-mar/75";

export function PageTitle({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-mar/75">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ title, children, className = "", actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-card ring-1 ring-mar/5 ${className}`}>
      {title || actions ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title ? <h2 className="text-lg font-extrabold">{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const STATUS_STYLES: Record<string, string> = {
  pending_payment: "bg-neutral-soft text-neutral-strong",
  paid_pending_confirmation: "bg-warn-soft text-terracota",
  confirmed: "bg-laguna text-mar",
  completed: "bg-ok-soft text-ok-strong",
  declined: "bg-error-soft text-error",
  refunded: "bg-violet-soft text-violet-strong",
  cancelled: "bg-neutral-soft text-neutral-strong",
  expired: "bg-neutral-soft text-neutral-strong",
  draft: "bg-neutral-soft text-neutral-strong",
  published: "bg-laguna text-mar",
  archived: "bg-sand-soft text-terracota",
  paid: "bg-ok-soft text-ok-strong",
  pending: "bg-warn-soft text-terracota",
  paused: "bg-neutral-soft text-neutral-strong",
  rejected: "bg-error-soft text-error",
  table_pending: "bg-warn-soft text-terracota",
  table_confirmed: "bg-laguna text-mar",
  table_completed: "bg-ok-soft text-ok-strong",
  table_no_show: "bg-sand-soft text-terracota",
  table_declined: "bg-error-soft text-error",
  table_cancelled: "bg-neutral-soft text-neutral-strong",
  table_expired: "bg-neutral-soft text-neutral-strong",
};

const OTHER_LABELS: Record<string, string> = {
  draft: "Borrador",
  published: "Publicada",
  archived: "Archivada",
  paid: "Pagado",
  pending: "Pendiente",
};

export function StatusBadge({ status, label: custom }: { status: string; label?: string }) {
  const label = custom ?? (isBookingStatus(status) ? STATUS_LABEL_ES[status] : (OTHER_LABELS[status] ?? status));
  return (
    <span className={`inline-flex items-center rounded-pill px-2.5 py-1 text-xs font-bold whitespace-nowrap ${STATUS_STYLES[status] ?? "bg-neutral-soft"}`}>
      {label}
    </span>
  );
}

/** Mensaje después de una acción (?ok=... / ?error=... en la URL). */
export function Flash({ ok, error }: { ok?: string | string[]; error?: string | string[] }) {
  const okText = Array.isArray(ok) ? ok[0] : ok;
  const errorText = Array.isArray(error) ? error[0] : error;
  if (!okText && !errorText) return null;
  return okText ? (
    <p role="status" className="mb-5 flex items-center gap-2 rounded-2xl bg-ok-soft p-3.5 font-semibold text-ok-strong">
      <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0" />
      {okText}
    </p>
  ) : (
    <p role="alert" className="mb-5 flex items-center gap-2 rounded-2xl bg-error-soft p-3.5 font-semibold text-error">
      <AlertCircle aria-hidden="true" className="h-5 w-5 shrink-0" />
      {errorText}
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-mar/20 p-6 text-center text-mar/70">{children}</p>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-mar/5">
      <p className="text-xs font-bold tracking-wide text-terracota uppercase">{label}</p>
      <p className="mt-1 font-display text-3xl font-extrabold">{value}</p>
      {hint ? <p className="mt-1 text-sm text-mar/75">{hint}</p> : null}
    </div>
  );
}
