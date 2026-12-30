"use client";

import { AlertCircle } from "lucide-react";
import { useActionState, useState } from "react";
import { saveRestaurant, type RestaurantFormState } from "@/app/admin/(panel)/restaurantes/actions";
import { HoursEditor } from "@/components/restaurants/hours-editor";
import { buttonClasses } from "@/components/ui/button";
import type { HoursRule } from "@/lib/restaurants/hours";
import type { Tables } from "@/lib/supabase/database.types";
import { MediaField } from "./media-field";
import { Card, hintClass, inputClass, labelClass } from "./ui";

const ERRORS: Record<string, string> = {
  required: "Obligatorio.",
  email: "Email inválido.",
  whatsapp: "Con código de país, ej. +507 6123 4567.",
  instagram: "Usuario de Instagram inválido.",
  number: "Número inválido.",
  party: "No puede superar las personas por horario.",
  days: "Elegí al menos un día en cada turno.",
  time: "Completá las horas.",
  range: "La última reserva tiene que ser después de la primera.",
  slug: "Solo minúsculas, números y guiones, sin repetir.",
  url: "Tiene que ser un link que empiece con https://",
  date: "Formato AAAA-MM-DD, separadas por coma.",
};

type TextKey =
  | "name" | "slug" | "cuisine" | "zone" | "address" | "map_url" | "instagram" | "contact_name" | "whatsapp" | "email"
  | "seats_per_slot" | "max_party" | "min_notice_hours" | "sort_order" | "description_es" | "description_en" | "internal_notes";

export function RestaurantForm({ restaurant, hours: initialHours }: { restaurant: Tables<"restaurants">; hours: HoursRule[] }) {
  const [state, action, pending] = useActionState<RestaurantFormState, FormData>(saveRestaurant, { status: "idle" });
  const [hours, setHours] = useState(initialHours);
  const [cover, setCover] = useState(restaurant.cover_image_url ?? "");
  // Controlados: si el guardado falla, no se pierde lo escrito.
  const [text, setText] = useState<Record<string, string>>({});
  const errors = state.status === "error" ? state.fieldErrors : {};
  const error = (name: string) => (errors[name] ? <p className="mt-1 text-sm font-semibold text-error">{ERRORS[errors[name]] ?? ERRORS.required}</p> : null);

  const field = (name: TextKey, label: string, opts: { hint?: string; rows?: number; type?: string } = {}) => {
    const shared = {
      id: `r-${name}`,
      name,
      value: text[name] ?? String(restaurant[name] ?? ""),
      onChange: (e: { target: { value: string } }) => setText((t) => ({ ...t, [name]: e.target.value })),
      "aria-invalid": !!errors[name],
      className: inputClass,
    };
    return (
      <div>
        <label htmlFor={shared.id} className={labelClass}>
          {label}
        </label>
        {opts.rows ? <textarea {...shared} rows={opts.rows} /> : <input {...shared} type={opts.type ?? "text"} />}
        {opts.hint ? <p className={hintClass}>{opts.hint}</p> : null}
        {error(name)}
      </div>
    );
  };

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="id" value={restaurant.id} />
      <input type="hidden" name="cover_image_url" value={cover} />
      {state.status === "error" ? (
        <p role="alert" className="flex items-center gap-2 rounded-2xl bg-error-soft p-3.5 font-semibold text-error">
          <AlertCircle aria-hidden="true" className="h-5 w-5" />
          {state.message}
        </p>
      ) : null}
      <Card title="Ficha pública">
        <div className="grid gap-4 md:grid-cols-2">
          {field("name", "Nombre")}
          {field("slug", "Dirección web", { hint: "bocasbylocals…/restaurants/ESTO" })}
          {field("cuisine", "Tipo de cocina")}
          {field("zone", "Isla o zona")}
          {field("address", "Dirección o cómo llegar")}
          {field("map_url", "Link de Google Maps")}
          {field("instagram", "Instagram")}
          {field("sort_order", "Orden en el listado", { type: "number", hint: "Los números más bajos van primero." })}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {field("description_es", "Descripción en español", { rows: 5 })}
          {field("description_en", "Descripción en inglés", { rows: 5, hint: "Si queda vacía, se muestra la otra." })}
        </div>
        <div className="mt-4">
          <MediaField label="Foto principal" kind="image" folder="restaurants" value={cover} onChange={setCover} hint="Horizontal, del lugar o de un plato propio." />
          {error("cover_image_url")}
        </div>
      </Card>
      <Card title="Reservas">
        <HoursEditor
          value={hours}
          onChange={setHours}
          locale="es"
          labels={{ from: "Primera reserva", to: "Última reserva", addShift: "Agregar otro turno", removeShift: "Quitar turno", shift: (n) => `Turno ${n}` }}
        />
        {error("hours")}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {field("seats_per_slot", "Personas por horario", { type: "number", hint: "Total que acepta en un mismo horario por la web." })}
          {field("max_party", "Máximo por reserva", { type: "number" })}
          {field("min_notice_hours", "Anticipación mínima (horas)", { type: "number" })}
          <div>
            <label htmlFor="r-slot" className={labelClass}>
              Un horario cada
            </label>
            <select id="r-slot" name="slot_minutes" defaultValue={restaurant.slot_minutes} key={restaurant.slot_minutes} className={inputClass}>
              {[15, 30, 60].map((n) => (
                <option key={n} value={n}>
                  {n} minutos
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-4">
          <label htmlFor="r-blackouts" className={labelClass}>
            Fechas cerradas
          </label>
          <input
            id="r-blackouts"
            name="blackout_dates"
            value={text.blackout_dates ?? restaurant.blackout_dates.join(", ")}
            onChange={(e) => setText((t) => ({ ...t, blackout_dates: e.target.value }))}
            aria-invalid={!!errors.blackout_dates}
            className={inputClass}
          />
          <p className={hintClass}>Días sin reservas, en formato AAAA-MM-DD y separados por coma.</p>
          {error("blackout_dates")}
        </div>
      </Card>
      <Card title="Contacto (privado)">
        <div className="grid gap-4 md:grid-cols-2">
          {field("contact_name", "Persona de contacto")}
          {field("whatsapp", "WhatsApp")}
          {field("email", "Email", { type: "email", hint: "Acá le llegan los pedidos de mesa." })}
        </div>
        <div className="mt-4">{field("internal_notes", "Notas internas", { rows: 3 })}</div>
      </Card>
      <button type="submit" disabled={pending} className={buttonClasses("dark", "md")}>
        {pending ? "Guardando…" : "Guardar cambios"}
      </button>
    </form>
  );
}
