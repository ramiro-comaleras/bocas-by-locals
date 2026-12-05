"use client";

import { AlertCircle, ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Tabs } from "radix-ui";
import { useActionState, useState } from "react";
import { saveSiteContent, type ContentFormState } from "@/app/admin/(panel)/contenido/actions";
import { buttonClasses } from "@/components/ui/button";
import type { SiteSettings } from "@/lib/content/site-settings";
import { MediaField } from "./media-field";
import { Card, hintClass, inputClass, labelClass } from "./ui";

type ExperienceOption = { id: string; title: string; status: string };

function move<T>(list: T[], index: number, delta: number): T[] {
  const next = [...list];
  const target = index + delta;
  if (target < 0 || target >= next.length) return list;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function ContentForm({ initial, experiences }: { initial: SiteSettings; experiences: ExperienceOption[] }) {
  const [values, setValues] = useState<SiteSettings>(initial);
  const [state, action, pending] = useActionState<ContentFormState, FormData>(saveSiteContent, { status: "idle" });
  const errors = state.status === "error" ? state.fieldErrors : {};

  const setHero = (patch: Partial<SiteSettings["hero"]>) => setValues((v) => ({ ...v, hero: { ...v.hero, ...patch } }));
  const setAbout = (patch: Partial<SiteSettings["about"]>) => setValues((v) => ({ ...v, about: { ...v.about, ...patch } }));
  const setContact = (patch: Partial<SiteSettings["contact"]>) => setValues((v) => ({ ...v, contact: { ...v.contact, ...patch } }));

  const input = (id: string, label: string, value: string, onChange: (v: string) => void, opts: { rows?: number; hint?: string; max?: number; placeholder?: string } = {}) => (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {opts.rows ? (
        <textarea id={id} rows={opts.rows} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} maxLength={opts.max} placeholder={opts.placeholder} />
      ) : (
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} maxLength={opts.max} placeholder={opts.placeholder} />
      )}
      {opts.hint ? <p className={hintClass}>{opts.hint}</p> : null}
      {errors[id] ? <p className="mt-1 text-sm font-semibold text-error">{errors[id]}</p> : null}
    </div>
  );

  const bilingual = (render: (lang: "es" | "en") => React.ReactNode) => (
    <Tabs.Root defaultValue="es">
      <Tabs.List aria-label="Idioma" className="mb-3 inline-flex rounded-pill bg-arena-50 p-1">
        {(["es", "en"] as const).map((lang) => (
          <Tabs.Trigger key={lang} value={lang} className="tap rounded-pill px-5 text-sm font-semibold data-[state=active]:bg-mar data-[state=active]:text-white">
            {lang === "es" ? "Español" : "English"}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value="es" className="space-y-4">
        {render("es")}
      </Tabs.Content>
      <Tabs.Content value="en" className="space-y-4">
        {render("en")}
      </Tabs.Content>
    </Tabs.Root>
  );

  const featured = values.featured_experience_ids;
  const byId = new Map(experiences.map((e) => [e.id, e]));

  return (
    <form action={action} className="space-y-6 pb-28">
      <input type="hidden" name="payload" value={JSON.stringify(values)} />
      {state.status === "error" ? (
        <p role="alert" className="flex items-center gap-2 rounded-2xl bg-[#FDECEA] p-3.5 font-semibold text-error">
          <AlertCircle aria-hidden="true" className="h-5 w-5" />
          {state.message}
        </p>
      ) : null}

      <Card title="Hero (portada del home)">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            {bilingual((lang) => (
              <>
                {input(`hero.title_${lang}`, "Título", values.hero[`title_${lang}`], (v) => setHero({ [`title_${lang}`]: v }), { max: 300 })}
                {input(`hero.subtitle_${lang}`, "Subtítulo", values.hero[`subtitle_${lang}`], (v) => setHero({ [`subtitle_${lang}`]: v }), { rows: 3, max: 300 })}
                {input(`hero.cta_label_${lang}`, "Texto del botón", values.hero[`cta_label_${lang}`], (v) => setHero({ [`cta_label_${lang}`]: v }), { max: 60 })}
                {input(`hero.media_alt_${lang}`, "Descripción de la imagen o video (accesibilidad)", values.hero[`media_alt_${lang}`], (v) => setHero({ [`media_alt_${lang}`]: v }), { max: 300 })}
              </>
            ))}
            {input("hero.cta_href", "Destino del botón", values.hero.cta_href, (v) => setHero({ cta_href: v }), {
              hint: "Una página del sitio (ej. /experiences o /experiences/tour-islas) o un link completo.",
            })}
          </div>
          <div className="space-y-4">
            <fieldset>
              <legend className={labelClass}>Tipo de portada</legend>
              <div className="mt-2 flex gap-4">
                {(["image", "video"] as const).map((type) => (
                  <label key={type} className="flex items-center gap-2">
                    <input type="radio" name="hero_media_type" checked={values.hero.media_type === type} onChange={() => setHero({ media_type: type })} className="h-5 w-5 accent-[#1F7A5C]" />
                    {type === "image" ? "Foto" : "Video"}
                  </label>
                ))}
              </div>
            </fieldset>
            <MediaField
              label={values.hero.media_type === "image" ? "Foto del hero" : "Video del hero"}
              kind={values.hero.media_type}
              folder="hero"
              value={values.hero.media_url}
              onChange={(url) => setHero({ media_url: url })}
              hint={values.hero.media_type === "image" ? "Horizontal, mínimo 1920 px de ancho." : "MP4 corto (10–20 s), sin sonido, hasta 50 MB."}
            />
            {values.hero.media_type === "video" ? (
              <MediaField
                label="Imagen de portada del video"
                kind="image"
                folder="hero"
                value={values.hero.video_poster_url}
                onChange={(url) => setHero({ video_poster_url: url })}
                hint="Se ve mientras carga el video y al compartir el link."
              />
            ) : null}
          </div>
        </div>
      </Card>

      <Card title="Experiencias destacadas">
        <p className="mb-3 text-sm text-mar/75">Elegí cuáles aparecen en el home y en qué orden (hasta 12). Solo se muestran las publicadas.</p>
        {featured.length > 0 ? (
          <ol className="mb-4 space-y-2">
            {featured.map((id, index) => (
              <li key={id} className="flex items-center gap-2 rounded-xl bg-arena-50 p-2 pl-3">
                <span className="font-bold">{index + 1}.</span>
                <span className="flex-1">
                  {byId.get(id)?.title ?? "Experiencia borrada"}
                  {byId.get(id) && byId.get(id)?.status !== "published" ? <span className="ml-2 text-xs font-bold text-terracota">(no publicada)</span> : null}
                </span>
                <button type="button" onClick={() => setValues((v) => ({ ...v, featured_experience_ids: move(featured, index, -1) }))} disabled={index === 0} className="tap inline-flex items-center justify-center rounded-lg hover:bg-white disabled:opacity-30" aria-label="Subir">
                  <ArrowUp aria-hidden="true" className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setValues((v) => ({ ...v, featured_experience_ids: move(featured, index, 1) }))} disabled={index === featured.length - 1} className="tap inline-flex items-center justify-center rounded-lg hover:bg-white disabled:opacity-30" aria-label="Bajar">
                  <ArrowDown aria-hidden="true" className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setValues((v) => ({ ...v, featured_experience_ids: featured.filter((x) => x !== id) }))} className="tap inline-flex items-center justify-center rounded-lg text-error hover:bg-white" aria-label="Quitar de destacadas">
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ol>
        ) : null}
        <label className="block max-w-md">
          <span className={labelClass}>Agregar destacada</span>
          <select
            value=""
            onChange={(e) => e.target.value && setValues((v) => ({ ...v, featured_experience_ids: [...featured, e.target.value].slice(0, 12) }))}
            className={inputClass}
          >
            <option value="">Elegí una experiencia…</option>
            {experiences
              .filter((e) => !featured.includes(e.id) && e.status === "published")
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
          </select>
        </label>
      </Card>

      <Card title="Quiénes somos">
        {bilingual((lang) => (
          <>
            {input(`about.title_${lang}`, "Título", values.about[`title_${lang}`], (v) => setAbout({ [`title_${lang}`]: v }), { max: 300 })}
            {input(`about.teaser_${lang}`, "Adelanto (aparece en el home)", values.about[`teaser_${lang}`], (v) => setAbout({ [`teaser_${lang}`]: v }), { rows: 3 })}
            {input(`about.body_${lang}`, "Texto completo (página Quiénes somos)", values.about[`body_${lang}`], (v) => setAbout({ [`body_${lang}`]: v }), {
              rows: 10,
              hint: "Admite **negrita**, listas y títulos con ##.",
            })}
          </>
        ))}
      </Card>

      <Card
        title={`Preguntas frecuentes (${values.faq.length})`}
        actions={
          <button type="button" onClick={() => setValues((v) => ({ ...v, faq: [...v.faq, { q_es: "", q_en: "", a_es: "", a_en: "" }] }))} className={buttonClasses("ghost", "sm", "ring-1 ring-mar/15")}>
            <Plus aria-hidden="true" className="h-4 w-4" /> Agregar pregunta
          </button>
        }
      >
        <ol className="space-y-4">
          {values.faq.map((item, index) => {
            const update = (patch: Partial<typeof item>) => setValues((v) => ({ ...v, faq: v.faq.map((f, i) => (i === index ? { ...f, ...patch } : f)) }));
            return (
              <li key={index} className="rounded-xl bg-arena-50 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-bold">Pregunta {index + 1}</span>
                  <span className="flex gap-1">
                    <button type="button" onClick={() => setValues((v) => ({ ...v, faq: move(v.faq, index, -1) }))} disabled={index === 0} className="tap inline-flex items-center justify-center rounded-lg hover:bg-white disabled:opacity-30" aria-label="Subir">
                      <ArrowUp aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => setValues((v) => ({ ...v, faq: move(v.faq, index, 1) }))} disabled={index === values.faq.length - 1} className="tap inline-flex items-center justify-center rounded-lg hover:bg-white disabled:opacity-30" aria-label="Bajar">
                      <ArrowDown aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => setValues((v) => ({ ...v, faq: v.faq.filter((_, i) => i !== index) }))} className="tap inline-flex items-center justify-center rounded-lg text-error hover:bg-white" aria-label={`Borrar pregunta ${index + 1}`}>
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </span>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {input(`faq.${index}.q_es`, "Pregunta (ES)", item.q_es, (v) => update({ q_es: v }), { max: 300 })}
                  {input(`faq.${index}.q_en`, "Question (EN)", item.q_en, (v) => update({ q_en: v }), { max: 300 })}
                  {input(`faq.${index}.a_es`, "Respuesta (ES)", item.a_es, (v) => update({ a_es: v }), { rows: 3 })}
                  {input(`faq.${index}.a_en`, "Answer (EN)", item.a_en, (v) => update({ a_en: v }), { rows: 3 })}
                </div>
              </li>
            );
          })}
        </ol>
      </Card>

      <Card title="Contacto">
        <div className="grid gap-4 md:grid-cols-3">
          {input("contact.whatsapp", "WhatsApp de Bocas by Locals", values.contact.whatsapp, (v) => setContact({ whatsapp: v.replace(/[^\d]/g, "") }), {
            hint: "Formato internacional, solo números, sin +. Ej.: 50761234567",
            placeholder: "507…",
          })}
          {input("contact.email", "Email", values.contact.email, (v) => setContact({ email: v.trim() }))}
          {input("contact.instagram", "Instagram", values.contact.instagram, (v) => setContact({ instagram: v.trim().replace(/^@/, "") }), { hint: "Solo el usuario, sin @." })}
        </div>
      </Card>

      <Card title="Política de cancelación general y recordatorios">
        {bilingual((lang) => (
          <>
            {input(`cancellation_policy_${lang}`, "Política general", values[`cancellation_policy_${lang}`], (v) => setValues((s) => ({ ...s, [`cancellation_policy_${lang}`]: v })), {
              rows: 6,
              hint: "Se muestra en /cancellation-policy. Pendiente de revisión legal.",
            })}
          </>
        ))}
        <div className="mt-4 max-w-xs">
          <label htmlFor="reminder_hour" className={labelClass}>
            Hora del recordatorio del día anterior
          </label>
          <select
            id="reminder_hour"
            value={values.reminder_hour}
            onChange={(e) => setValues((v) => ({ ...v, reminder_hour: Number(e.target.value) }))}
            className={inputClass}
          >
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>
                Desde las {String(h).padStart(2, "0")}:00 (hora de Panamá)
              </option>
            ))}
          </select>
          <p className={hintClass}>El email sale en la primera tarea programada después de esta hora.</p>
        </div>
      </Card>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-mar/10 bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-5xl items-center justify-end gap-3">
          {state.status === "error" ? <p className="mr-auto text-sm font-semibold text-error">{state.message}</p> : null}
          <button type="submit" disabled={pending} className={buttonClasses("primary", "md")}>
            {pending ? "Guardando…" : "Guardar contenido"}
          </button>
        </div>
      </div>
    </form>
  );
}
