"use client";

import { AlertCircle, CalendarX, Eye, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { Tabs } from "radix-ui";
import { useActionState, useState, type ReactNode } from "react";
import { saveExperience, type SaveExperienceState } from "@/app/admin/(panel)/experiencias/actions";
import { buttonClasses } from "@/components/ui/button";
import { slugify } from "@/lib/admin/experience-schema";
import { defaultSchedule, type ExperienceFormValues } from "@/lib/admin/experience-form-values";
import { GalleryEditor } from "./gallery-editor";
import { MediaField } from "./media-field";
import { Card, hintClass, inputClass, labelClass } from "./ui";

type Option = { id: string; name: string };

const WEEKDAYS = [
  { value: 1, label: "Lu" },
  { value: 2, label: "Ma" },
  { value: 3, label: "Mi" },
  { value: 4, label: "Ju" },
  { value: 5, label: "Vi" },
  { value: 6, label: "Sá" },
  { value: 0, label: "Do" },
];
const LANGUAGES = [
  { code: "es", label: "Español" },
  { code: "en", label: "Inglés" },
  { code: "fr", label: "Francés" },
  { code: "de", label: "Alemán" },
  { code: "it", label: "Italiano" },
  { code: "pt", label: "Portugués" },
];

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-error">
      <AlertCircle aria-hidden="true" className="h-4 w-4" />
      {message}
    </p>
  );
}

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span className={`text-xs ${value.length > max ? "font-bold text-error" : "text-mar/60"}`}>
      {value.length}/{max}
    </span>
  );
}

export function ExperienceForm({
  initial,
  providers,
  categories,
}: {
  initial: ExperienceFormValues;
  providers: Option[];
  categories: Option[];
}) {
  const [values, setValues] = useState<ExperienceFormValues>(initial);
  const [state, action, pending] = useActionState<SaveExperienceState, FormData>(saveExperience, { status: "idle" });
  const errors = state.status === "error" ? state.fieldErrors : {};
  const set = <K extends keyof ExperienceFormValues>(key: K, value: ExperienceFormValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  const text = (key: keyof ExperienceFormValues, label: string, opts: { max?: number; hint?: string; textarea?: number; placeholder?: string } = {}) => {
    const value = String(values[key] ?? "");
    const id = `f-${String(key)}`;
    return (
      <div>
        <div className="flex items-end justify-between gap-2">
          <label htmlFor={id} className={labelClass}>
            {label}
          </label>
          {opts.max ? <Counter value={value} max={opts.max} /> : null}
        </div>
        {opts.textarea ? (
          <textarea
            id={id}
            rows={opts.textarea}
            value={value}
            placeholder={opts.placeholder}
            onChange={(e) => set(key, e.target.value as never)}
            aria-invalid={!!errors[key]}
            className={inputClass}
          />
        ) : (
          <input
            id={id}
            value={value}
            placeholder={opts.placeholder}
            onChange={(e) => set(key, e.target.value as never)}
            aria-invalid={!!errors[key]}
            className={inputClass}
          />
        )}
        {opts.hint ? <p className={hintClass}>{opts.hint}</p> : null}
        <FieldError message={errors[key]} />
      </div>
    );
  };

  const listField = (key: keyof ExperienceFormValues, label: string) => {
    const id = `f-${String(key)}`;
    return (
      <div>
        <label htmlFor={id} className={labelClass}>
          {label}
        </label>
        <textarea
          id={id}
          rows={4}
          value={(values[key] as string[]).join("\n")}
          onChange={(e) => set(key, e.target.value.split("\n") as never)}
          className={inputClass}
          placeholder="Un ítem por línea"
        />
        <p className={hintClass}>Un ítem por línea.</p>
        <FieldError message={errors[key]} />
      </div>
    );
  };

  const number = (key: keyof ExperienceFormValues, label: string, hint?: string) => {
    const id = `f-${String(key)}`;
    return (
      <div>
        <label htmlFor={id} className={labelClass}>
          {label}
        </label>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          value={Number(values[key])}
          onChange={(e) => set(key, (Number.parseInt(e.target.value, 10) || 0) as never)}
          aria-invalid={!!errors[key]}
          className={inputClass}
        />
        {hint ? <p className={hintClass}>{hint}</p> : null}
        <FieldError message={errors[key]} />
      </div>
    );
  };

  const languageTab = (lang: "es" | "en"): ReactNode => (
    <div className="space-y-4">
      {text(`title_${lang}`, "Título", { max: 160 })}
      {text(`summary_${lang}`, "Resumen (aparece en las tarjetas)", { max: 160, textarea: 2 })}
      {text(`description_${lang}`, "Descripción", {
        textarea: 10,
        hint: "Admite formato simple: **negrita**, listas con -, títulos con ##, links [texto](https://...).",
      })}
      <div className="grid gap-4 md:grid-cols-3">
        {listField(`includes_${lang}`, "Qué incluye")}
        {listField(`not_included_${lang}`, "Qué no incluye")}
        {listField(`what_to_bring_${lang}`, "Qué llevar")}
      </div>
      {text(`meeting_point_${lang}`, "Punto de encuentro", { max: 300 })}
      {text(`cancellation_policy_${lang}`, "Política de cancelación de esta experiencia", { textarea: 3 })}
      <details className="rounded-xl bg-arena-50 p-3">
        <summary className="cursor-pointer text-sm font-semibold">SEO (opcional)</summary>
        <div className="mt-3 space-y-3">
          {text(`seo_title_${lang}`, "Título para Google", { max: 70, hint: "Si queda vacío se usa el título." })}
          {text(`seo_description_${lang}`, "Descripción para Google", { max: 160, textarea: 2, hint: "Si queda vacío se usa el resumen." })}
        </div>
      </details>
    </div>
  );

  const payload = JSON.stringify({
    ...values,
    category_id: values.category_id,
    includes_en: values.includes_en.map((s) => s.trim()).filter(Boolean),
    includes_es: values.includes_es.map((s) => s.trim()).filter(Boolean),
    not_included_en: values.not_included_en.map((s) => s.trim()).filter(Boolean),
    not_included_es: values.not_included_es.map((s) => s.trim()).filter(Boolean),
    what_to_bring_en: values.what_to_bring_en.map((s) => s.trim()).filter(Boolean),
    what_to_bring_es: values.what_to_bring_es.map((s) => s.trim()).filter(Boolean),
  });

  const hours = Math.floor(values.duration_minutes / 60);
  const minutes = values.duration_minutes % 60;

  return (
    <form action={action} className="space-y-6 pb-28">
      <input type="hidden" name="payload" value={payload} />

      {state.status === "error" ? (
        <p role="alert" className="flex items-center gap-2 rounded-2xl bg-[#FDECEA] p-3.5 font-semibold text-error">
          <AlertCircle aria-hidden="true" className="h-5 w-5" />
          {state.message}
        </p>
      ) : null}

      <Card title="Básicos">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label htmlFor="f-status" className={labelClass}>
              Estado
            </label>
            <select id="f-status" value={values.status} onChange={(e) => set("status", e.target.value as ExperienceFormValues["status"])} className={inputClass}>
              <option value="draft">Borrador (no se ve en el sitio)</option>
              <option value="published">Publicada</option>
              <option value="archived">Archivada</option>
            </select>
            <FieldError message={errors.status} />
          </div>
          <div>
            <label htmlFor="f-provider" className={labelClass}>
              Proveedor
            </label>
            <select id="f-provider" value={values.provider_id} onChange={(e) => set("provider_id", e.target.value)} aria-invalid={!!errors.provider_id} className={inputClass}>
              <option value="">Elegí un proveedor</option>
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <FieldError message={errors.provider_id} />
          </div>
          <div>
            <label htmlFor="f-category" className={labelClass}>
              Categoría
            </label>
            <select id="f-category" value={values.category_id} onChange={(e) => set("category_id", e.target.value)} className={inputClass}>
              <option value="">Sin categoría</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-type" className={labelClass}>
              Tipo
            </label>
            <select id="f-type" value={values.type} onChange={(e) => set("type", e.target.value as ExperienceFormValues["type"])} className={inputClass}>
              <option value="tour">Tour</option>
              <option value="experience">Experiencia</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="f-slug" className={labelClass}>
              Dirección web (slug)
            </label>
            <div className="flex gap-2">
              <input id="f-slug" value={values.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} aria-invalid={!!errors.slug} className={inputClass} placeholder="tour-islas" />
              <button
                type="button"
                className={buttonClasses("ghost", "sm", "mt-1 shrink-0 ring-1 ring-mar/15")}
                onClick={() => set("slug", slugify(values.title_es || values.title_en))}
              >
                Generar del título
              </button>
            </div>
            <p className={hintClass}>Queda así: /es/experiences/{values.slug || "…"}. Mejor no cambiarla una vez publicada.</p>
            <FieldError message={errors.slug} />
          </div>
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={values.featured} onChange={(e) => set("featured", e.target.checked)} className="h-5 w-5 accent-[#1F7A5C]" />
            <span className="text-sm font-semibold">Destacada</span>
          </label>
          {number("sort_order", "Orden en el listado", "Menor número = aparece antes.")}
        </div>
      </Card>

      <Card title="Textos">
        <Tabs.Root defaultValue="es">
          <Tabs.List aria-label="Idioma" className="mb-4 inline-flex rounded-pill bg-arena-50 p-1">
            {(["es", "en"] as const).map((lang) => (
              <Tabs.Trigger
                key={lang}
                value={lang}
                className="tap rounded-pill px-5 text-sm font-semibold data-[state=active]:bg-mar data-[state=active]:text-white"
              >
                {lang === "es" ? "Español" : "English"}
                {Object.keys(errors).some((k) => k.endsWith(`_${lang}`)) ? " ·  !" : ""}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          <Tabs.Content value="es">{languageTab("es")}</Tabs.Content>
          <Tabs.Content value="en">{languageTab("en")}</Tabs.Content>
        </Tabs.Root>
      </Card>

      <Card title="Precio, grupo y logística">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <fieldset className="md:col-span-2">
            <legend className={labelClass}>Cómo se cobra</legend>
            <div className="mt-2 flex flex-wrap gap-4">
              {[
                ["per_person", "Por persona"],
                ["per_group", "Por grupo (precio fijo)"],
              ].map(([value, label]) => (
                <label key={value} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="pricing_mode_ui"
                    checked={values.pricing_mode === value}
                    onChange={() => set("pricing_mode", value as ExperienceFormValues["pricing_mode"])}
                    className="h-5 w-5 accent-[#1F7A5C]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="f-price" className={labelClass}>
              Precio (USD)
            </label>
            <input id="f-price" inputMode="decimal" value={values.price} onChange={(e) => set("price", e.target.value)} aria-invalid={!!errors.price} className={inputClass} placeholder="45.00" />
            <FieldError message={errors.price} />
          </div>
          {number("min_notice_hours", "Anticipación mínima (horas)", "Por defecto 14.")}
          {number("min_people", "Mínimo de personas por reserva")}
          {number("max_people", "Máximo de personas por reserva")}
          {number("capacity_per_departure", "Cupo por salida", "Total de personas por horario, sumando reservas.")}
          <div>
            <p className={labelClass}>Duración</p>
            <div className="flex gap-2">
              <label className="block flex-1">
                <span className="sr-only">Horas</span>
                <input
                  type="number"
                  min={0}
                  value={hours}
                  onChange={(e) => set("duration_minutes", (Number.parseInt(e.target.value, 10) || 0) * 60 + minutes)}
                  className={inputClass}
                />
                <span className="text-xs">horas</span>
              </label>
              <label className="block flex-1">
                <span className="sr-only">Minutos</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  step={5}
                  value={minutes}
                  onChange={(e) => set("duration_minutes", hours * 60 + Math.min(59, Number.parseInt(e.target.value, 10) || 0))}
                  className={inputClass}
                />
                <span className="text-xs">minutos</span>
              </label>
            </div>
            <FieldError message={errors.duration_minutes} />
          </div>
          <fieldset className="md:col-span-2">
            <legend className={labelClass}>Idiomas del guía</legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {LANGUAGES.map((l) => (
                <label key={l.code} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={values.languages.includes(l.code)}
                    onChange={(e) => set("languages", e.target.checked ? [...values.languages, l.code] : values.languages.filter((x) => x !== l.code))}
                    className="h-5 w-5 accent-[#1F7A5C]"
                  />
                  {l.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="md:col-span-2">{text("meeting_point_map_url", "Link del punto de encuentro en Google Maps", { placeholder: "https://maps.app.goo.gl/..." })}</div>
        </div>
      </Card>

      <Card title="Fotos y video">
        <div className="grid gap-6 lg:grid-cols-2">
          <MediaField
            label="Foto de portada"
            kind="image"
            folder="experiences"
            value={values.cover_image_url}
            onChange={(url) => set("cover_image_url", url)}
            hint="Horizontal, buena luz. Se usa en las tarjetas y al compartir el link."
            error={errors.cover_image_url}
          />
          <MediaField
            label="Video (opcional)"
            kind="video"
            folder="experiences"
            value={values.video_url}
            onChange={(url) => set("video_url", url)}
            hint="MP4 de hasta 50 MB, o un link de YouTube/Vimeo."
          />
        </div>
        <h3 className="mt-6 mb-2 text-base font-extrabold">Galería</h3>
        <GalleryEditor
          items={values.gallery}
          onChange={(items) => set("gallery", items)}
          coverUrl={values.cover_image_url}
          onCoverChange={(url) => set("cover_image_url", url)}
        />
      </Card>

      <Card title="Horarios" actions={<button type="button" onClick={() => set("schedules", [...values.schedules, defaultSchedule()])} className={buttonClasses("ghost", "sm", "ring-1 ring-mar/15")}><Plus aria-hidden="true" className="h-4 w-4" />Agregar horario</button>}>
        <FieldError message={errors.schedules} />
        {values.schedules.length === 0 ? <p className="text-sm text-mar/70">Sin horarios no aparecen fechas para reservar.</p> : null}
        <ul className="space-y-3">
          {values.schedules.map((schedule, index) => {
            const update = (patch: Partial<typeof schedule>) =>
              set("schedules", values.schedules.map((s, i) => (i === index ? { ...s, ...patch } : s)));
            return (
              <li key={index} className="rounded-xl bg-arena-50 p-3">
                <fieldset>
                  <legend className="sr-only">Horario {index + 1}</legend>
                  <div className="flex flex-wrap items-end gap-3">
                    <div role="group" aria-label="Días de la semana" className="flex flex-wrap gap-1">
                      {WEEKDAYS.map((d) => {
                        const on = schedule.weekdays.includes(d.value);
                        return (
                          <button
                            key={d.value}
                            type="button"
                            aria-pressed={on}
                            onClick={() => update({ weekdays: on ? schedule.weekdays.filter((w) => w !== d.value) : [...schedule.weekdays, d.value] })}
                            className={`tap rounded-lg px-2.5 text-sm font-bold ${on ? "bg-mar text-white" : "bg-white text-mar ring-1 ring-mar/15"}`}
                          >
                            {d.label}
                          </button>
                        );
                      })}
                    </div>
                    <label className="block">
                      <span className="text-xs font-semibold">Hora de salida</span>
                      <input type="time" value={schedule.start_time} onChange={(e) => update({ start_time: e.target.value })} className={inputClass} />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold">Desde</span>
                      <input type="date" value={schedule.valid_from} onChange={(e) => update({ valid_from: e.target.value })} className={inputClass} />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold">Hasta (opcional)</span>
                      <input type="date" value={schedule.valid_to} onChange={(e) => update({ valid_to: e.target.value })} className={inputClass} />
                    </label>
                    <button
                      type="button"
                      onClick={() => set("schedules", values.schedules.filter((_, i) => i !== index))}
                      className="tap inline-flex items-center justify-center rounded-lg text-error hover:bg-[#FDECEA]"
                      aria-label={`Quitar horario ${index + 1}`}
                    >
                      <Trash2 aria-hidden="true" className="h-5 w-5" />
                    </button>
                  </div>
                  {Object.entries(errors)
                    .filter(([k]) => k.startsWith(`schedules.${index}.`))
                    .map(([k, m]) => (
                      <FieldError key={k} message={m} />
                    ))}
                </fieldset>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Fechas bloqueadas" actions={<button type="button" onClick={() => set("blackouts", [...values.blackouts, { date: "", reason: "" }])} className={buttonClasses("ghost", "sm", "ring-1 ring-mar/15")}><CalendarX aria-hidden="true" className="h-4 w-4" />Bloquear fecha</button>}>
        {values.blackouts.length === 0 ? <p className="text-sm text-mar/70">Ninguna. Usalo para feriados, mal clima previsto o cuando el proveedor no puede.</p> : null}
        <ul className="space-y-2">
          {values.blackouts.map((blackout, index) => (
            <li key={index} className="flex flex-wrap items-end gap-3 rounded-xl bg-arena-50 p-3">
              <label className="block">
                <span className="text-xs font-semibold">Fecha</span>
                <input
                  type="date"
                  value={blackout.date}
                  onChange={(e) => set("blackouts", values.blackouts.map((b, i) => (i === index ? { ...b, date: e.target.value } : b)))}
                  className={inputClass}
                />
              </label>
              <label className="block flex-1">
                <span className="text-xs font-semibold">Motivo (interno)</span>
                <input
                  value={blackout.reason}
                  onChange={(e) => set("blackouts", values.blackouts.map((b, i) => (i === index ? { ...b, reason: e.target.value } : b)))}
                  className={inputClass}
                  maxLength={300}
                />
              </label>
              <button
                type="button"
                onClick={() => set("blackouts", values.blackouts.filter((_, i) => i !== index))}
                className="tap inline-flex items-center justify-center rounded-lg text-error hover:bg-[#FDECEA]"
                aria-label="Quitar fecha bloqueada"
              >
                <Trash2 aria-hidden="true" className="h-5 w-5" />
              </button>
              {errors[`blackouts.${index}.date`] ? <FieldError message={errors[`blackouts.${index}.date`]} /> : null}
            </li>
          ))}
        </ul>
      </Card>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-mar/10 bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-end gap-3">
          {state.status === "error" ? <p className="mr-auto text-sm font-semibold text-error">{state.message}</p> : null}
          {values.id ? (
            <Link href={`/admin/experiencias/${values.id}/vista-previa`} target="_blank" className={buttonClasses("ghost", "md", "ring-1 ring-mar/15")}>
              <Eye aria-hidden="true" className="h-4 w-4" />
              Vista previa
            </Link>
          ) : null}
          <button type="submit" disabled={pending} className={buttonClasses("primary", "md")}>
            {pending ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </div>
    </form>
  );
}
