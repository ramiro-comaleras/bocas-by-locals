import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";
import { STATUS_LABEL_ES, isBookingStatus } from "@/lib/booking-status";

export const inputClass =
  "mt-1 block w-full rounded-xl border border-mar/25 bg-white px-3.5 py-2.5 text-[0.95rem] text-mar placeholder:text-mar/40 focus:border-mar aria-[invalid=true]:border-error";
export const labelClass = "text-sm font-semibold text-mar";
export const hintClass = "mt-1 text-xs text-mar/65";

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
  pending_payment: "bg-[#EEF1F2] text-[#3D545B]",
  paid_pending_confirmation: "bg-[#FFE7D6] text-terracota",
  confirmed: "bg-laguna text-mar",
  completed: "bg-[#DDEFE6] text-palmera",
  declined: "bg-[#FDECEA] text-error",
  refunded: "bg-[#EDE7F6] text-[#4A2F7A]",
  cancelled: "bg-[#EEF1F2] text-[#3D545B]",
  expired: "bg-[#EEF1F2] text-[#3D545B]",
  draft: "bg-[#EEF1F2] text-[#3D545B]",
  published: "bg-laguna text-mar",
  archived: "bg-[#F1E9DA] text-terracota",
  paid: "bg-[#DDEFE6] text-palmera",
  pending: "bg-[#FFE7D6] text-terracota",
};

const OTHER_LABELS: Record<string, string> = {
  draft: "Borrador",
  published: "Publicada",
  archived: "Archivada",
  paid: "Pagado",
  pending: "Pendiente",
};

export function StatusBadge({ status }: { status: string }) {
  const label = isBookingStatus(status) ? STATUS_LABEL_ES[status] : (OTHER_LABELS[status] ?? status);
  return (
    <span className={`inline-flex items-center rounded-pill px-2.5 py-1 text-xs font-bold whitespace-nowrap ${STATUS_STYLES[status] ?? "bg-[#EEF1F2]"}`}>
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
    <p role="status" className="mb-5 flex items-center gap-2 rounded-2xl bg-[#DDEFE6] p-3.5 font-semibold text-palmera">
      <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0" />
      {okText}
    </p>
  ) : (
    <p role="alert" className="mb-5 flex items-center gap-2 rounded-2xl bg-[#FDECEA] p-3.5 font-semibold text-error">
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
      {hint ? <p className="mt-1 text-sm text-mar/65">{hint}</p> : null}
    </div>
  );
}
