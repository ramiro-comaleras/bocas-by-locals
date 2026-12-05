import type { ReactNode } from "react";

/** Encabezado de páginas internas con fondo arena y ola. */
export function PageHeader({ title, intro, eyebrow }: { title: string; intro?: ReactNode; eyebrow?: string }) {
  return (
    <section className="bg-arena-50">
      <div className="container-page py-12 md:py-16">
        {eyebrow ? <p className="text-sm font-semibold tracking-wide text-terracota uppercase">{eyebrow}</p> : null}
        <h1 className="mt-1 max-w-3xl text-4xl md:text-6xl">{title}</h1>
        {intro ? <div className="mt-4 max-w-2xl text-lg text-mar/80">{intro}</div> : null}
      </div>
    </section>
  );
}
