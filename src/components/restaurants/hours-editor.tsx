"use client";

import { Plus, Trash2 } from "lucide-react";
import type { HoursRule } from "@/lib/restaurants/hours";
import { fieldClass } from "./fields";

export type HoursLabels = { from: string; to: string; addShift: string; removeShift: string; shift: (n: number) => string };

/** Lunes primero, como se lee una semana de trabajo. 0 = domingo. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** Turnos de reserva: días + primera y última hora. Se envía como JSON en el campo oculto `hours`. */
export function HoursEditor({ value, onChange, locale, labels }: { value: HoursRule[]; onChange: (value: HoursRule[]) => void; locale: string; labels: HoursLabels }) {
  const names = (style: "short" | "long") => (day: number) =>
    // 2026-11-01 fue domingo
    new Intl.DateTimeFormat(locale === "es" ? "es-PA" : "en-US", { weekday: style, timeZone: "UTC" }).format(new Date(Date.UTC(2026, 10, 1 + day)));
  const short = names("short");
  const long = names("long");
  const update = (index: number, patch: Partial<HoursRule>) => onChange(value.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)));

  return (
    <div className="space-y-4">
      <input type="hidden" name="hours" value={JSON.stringify(value)} />
      {value.map((rule, index) => (
        <fieldset key={index} className="rounded-2xl border border-mar/15 p-4">
          <legend className="px-1 text-sm font-semibold">{labels.shift(index + 1)}</legend>
          <div className="flex flex-wrap gap-2">
            {WEEK.map((day) => {
              const active = rule.weekdays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update(index, { weekdays: active ? rule.weekdays.filter((d) => d !== day) : [...rule.weekdays, day].sort() })}
                  className={`tap rounded-pill border px-3 text-sm font-semibold transition-colors ${
                    active ? "border-mar bg-mar text-white" : "border-mar/25 bg-white hover:border-mar"
                  }`}
                >
                  <span aria-hidden="true">{short(day).replace(".", "")}</span>
                  <span className="sr-only">{long(day)}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {(["from", "to"] as const).map((key) => (
              <label key={key} className="text-sm font-semibold">
                {labels[key]}
                <input type="time" step={900} value={rule[key]} onChange={(e) => update(index, { [key]: e.target.value })} className={fieldClass} />
              </label>
            ))}
          </div>
          {value.length > 1 ? (
            <button
              type="button"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              className="tap mt-2 -ml-2 inline-flex items-center gap-2 rounded-pill px-2 text-sm font-semibold text-error"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
              {labels.removeShift}
            </button>
          ) : null}
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() => onChange([...value, { weekdays: value.at(-1)?.weekdays ?? [], from: "12:00", to: "14:30" }])}
        className="tap inline-flex items-center gap-2 rounded-pill border border-mar/25 px-4 text-sm font-semibold hover:border-mar"
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
        {labels.addShift}
      </button>
    </div>
  );
}
