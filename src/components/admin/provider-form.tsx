"use client";

import { AlertCircle, Lock } from "lucide-react";
import { useActionState } from "react";
import { saveProvider, type ProviderFormState } from "@/app/admin/(panel)/proveedores/actions";
import { buttonClasses } from "@/components/ui/button";
import type { Tables } from "@/lib/supabase/database.types";
import { Card, hintClass, inputClass, labelClass } from "./ui";

export function ProviderForm({ provider }: { provider?: Tables<"providers"> }) {
  const [state, action, pending] = useActionState<ProviderFormState, FormData>(saveProvider, { status: "idle" });
  const errors = state.status === "error" ? state.fieldErrors : {};
  const field = (name: string, label: string, props: { defaultValue?: string | number | null; type?: string; hint?: string; inputMode?: "decimal" | "tel" | "email" } = {}) => (
    <div>
      <label htmlFor={`p-${name}`} className={labelClass}>
        {label}
      </label>
      <input
        id={`p-${name}`}
        name={name}
        type={props.type ?? "text"}
        inputMode={props.inputMode}
        defaultValue={props.defaultValue ?? ""}
        aria-invalid={!!errors[name]}
        className={inputClass}
      />
      {props.hint ? <p className={hintClass}>{props.hint}</p> : null}
      {errors[name] ? <p className="mt-1 text-sm font-semibold text-error">{errors[name]}</p> : null}
    </div>
  );

  return (
    <form action={action} className="max-w-3xl space-y-6">
      {provider ? <input type="hidden" name="id" value={provider.id} /> : null}
      {state.status === "error" ? (
        <p role="alert" className="flex items-center gap-2 rounded-2xl bg-[#FDECEA] p-3.5 font-semibold text-error">
          <AlertCircle aria-hidden="true" className="h-5 w-5" />
          {state.message}
        </p>
      ) : null}
      <Card title="Datos">
        <div className="grid gap-4 md:grid-cols-2">
          {field("name", "Nombre del proveedor", { defaultValue: provider?.name, hint: "Se muestra en la ficha como “Organiza: …”." })}
          {field("contact_name", "Persona de contacto", { defaultValue: provider?.contact_name })}
          {field("whatsapp", "WhatsApp", { defaultValue: provider?.whatsapp, inputMode: "tel", hint: "Con código de país: +507 6123 4567" })}
          {field("email", "Email (recibe los avisos con Confirmo / No puedo)", { defaultValue: provider?.email, inputMode: "email", type: "email" })}
          {field("commission_pct", "Comisión (%)", { defaultValue: provider?.commission_pct ?? 18, inputMode: "decimal", hint: "Se copia a cada reserva al momento de reservar." })}
          <label className="flex items-center gap-3 self-end pb-2">
            <input type="checkbox" name="active" defaultChecked={provider?.active ?? true} className="h-5 w-5 accent-[#1F7A5C]" />
            <span className="text-sm font-semibold">Activo (si se desactiva, sus experiencias no se pueden reservar)</span>
          </label>
        </div>
      </Card>
      <Card title="Datos de pago (privado)">
        <label htmlFor="p-payout_notes" className="sr-only">
          Datos de pago
        </label>
        <textarea id="p-payout_notes" name="payout_notes" rows={4} defaultValue={provider?.payout_notes ?? ""} className={inputClass} placeholder="Banco, número de cuenta, Yappy…" />
        <p className={`${hintClass} flex items-center gap-1`}>
          <Lock aria-hidden="true" className="h-3.5 w-3.5" /> Solo lo ve el equipo en el panel. Nunca se muestra en el sitio.
        </p>
      </Card>
      <button type="submit" disabled={pending} className={buttonClasses("primary", "md")}>
        {pending ? "Guardando…" : "Guardar proveedor"}
      </button>
    </form>
  );
}
