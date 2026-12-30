"use client";

import { AlertCircle, Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";

export const fieldClass =
  "mt-1.5 block w-full rounded-2xl border border-mar/25 bg-white px-4 py-3 text-base text-mar placeholder:text-mar/60 focus:border-mar aria-[invalid=true]:border-error";

export function ErrorText({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-error">
      <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
      {children}
    </p>
  );
}

/** Campo de texto con etiqueta, ayuda y error enlazados para lectores de pantalla. */
export function TextField({
  name,
  label,
  hint,
  error,
  rows,
  className = "",
  ...input
}: {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  rows?: number;
  className?: string;
  defaultValue?: string;
  type?: string;
  inputMode?: "email" | "tel" | "numeric";
  autoComplete?: string;
  placeholder?: string;
  maxLength?: number;
  min?: number;
}) {
  const shared = {
    id: name,
    name,
    "aria-invalid": !!error,
    "aria-describedby": [error ? `${name}-error` : "", hint ? `${name}-hint` : ""].filter(Boolean).join(" ") || undefined,
    className: fieldClass,
  };
  return (
    <div className={className}>
      <label htmlFor={name} className="text-sm font-semibold">
        {label}
      </label>
      {rows ? (
        <textarea {...shared} rows={rows} maxLength={input.maxLength} defaultValue={input.defaultValue} />
      ) : (
        <input {...shared} {...input} />
      )}
      {hint ? (
        <p id={`${name}-hint`} className="mt-1 text-sm text-mar/75">
          {hint}
        </p>
      ) : null}
      {error ? <ErrorText id={`${name}-error`}>{error}</ErrorText> : null}
    </div>
  );
}

/** Campo trampa contra bots: oculto para personas y lectores de pantalla. */
export function Honeypot({ label }: { label: string }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label htmlFor="website">{label}</label>
      <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
    </div>
  );
}

export function Stepper({
  value,
  max,
  onChange,
  label,
  decrease,
  increase,
}: {
  value: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  decrease: string;
  increase: string;
}) {
  const button = "tap inline-flex items-center justify-center rounded-full border border-mar/25 hover:border-mar disabled:opacity-30";
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <button type="button" className={button} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={decrease}>
        <Minus aria-hidden="true" className="h-5 w-5" />
      </button>
      <output aria-live="polite" className="min-w-12 text-center font-display text-2xl font-extrabold">
        {value}
      </output>
      <button type="button" className={button} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={increase}>
        <Plus aria-hidden="true" className="h-5 w-5" />
      </button>
    </div>
  );
}
