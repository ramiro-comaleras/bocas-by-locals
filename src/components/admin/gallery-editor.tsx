"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical, ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import type { GalleryItem } from "@/lib/content/experiences";
import { uploadMedia } from "@/lib/client/upload";
import { inputClass } from "./ui";

type Props = {
  items: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
  coverUrl: string;
  onCoverChange: (url: string) => void;
};

function Row({
  item,
  index,
  total,
  isCover,
  onUpdate,
  onMove,
  onRemove,
  onCover,
}: {
  item: GalleryItem;
  index: number;
  total: number;
  isCover: boolean;
  onUpdate: (patch: Partial<GalleryItem>) => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
  onCover: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.url });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`grid gap-3 rounded-xl bg-white p-3 ring-1 ring-mar/10 sm:grid-cols-[auto_120px_1fr_auto] sm:items-center ${isDragging ? "z-10 shadow-float" : ""}`}
    >
      <button
        type="button"
        className="tap hidden cursor-grab items-center justify-center rounded-lg text-mar/75 hover:bg-arena-50 sm:inline-flex"
        aria-label={`Arrastrar foto ${index + 1}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical aria-hidden="true" className="h-5 w-5" />
      </button>
      <div className="relative h-20 w-full overflow-hidden rounded-lg bg-arena-50 sm:w-[120px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- miniatura del panel */}
        <img src={item.url} alt="" className="h-full w-full object-cover" />
        {isCover ? (
          <span className="absolute top-1 left-1 rounded-pill bg-coral px-2 py-0.5 text-[10px] font-bold text-mar">Portada</span>
        ) : null}
      </div>
      <div className="grid gap-2">
        <label className="block">
          <span className="text-xs font-semibold">Texto alternativo (ES)</span>
          <input value={item.alt_es} onChange={(e) => onUpdate({ alt_es: e.target.value })} className={inputClass} placeholder="Qué se ve en la foto" maxLength={300} />
        </label>
        <label className="block">
          <span className="text-xs font-semibold">Texto alternativo (EN)</span>
          <input value={item.alt_en} onChange={(e) => onUpdate({ alt_en: e.target.value })} className={inputClass} placeholder="What the photo shows" maxLength={300} />
        </label>
      </div>
      <div className="flex flex-wrap gap-1 sm:flex-col">
        <button type="button" onClick={() => onMove(-1)} disabled={index === 0} className="tap inline-flex items-center justify-center rounded-lg hover:bg-arena-50 disabled:opacity-30" aria-label="Subir">
          <ArrowUp aria-hidden="true" className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} className="tap inline-flex items-center justify-center rounded-lg hover:bg-arena-50 disabled:opacity-30" aria-label="Bajar">
          <ArrowDown aria-hidden="true" className="h-4 w-4" />
        </button>
        <button type="button" onClick={onCover} disabled={isCover} className="tap inline-flex items-center justify-center rounded-lg hover:bg-arena-50 disabled:opacity-30" aria-label="Usar como portada">
          <Star aria-hidden="true" className="h-4 w-4" />
        </button>
        <button type="button" onClick={onRemove} className="tap inline-flex items-center justify-center rounded-lg text-error hover:bg-error-soft" aria-label="Quitar foto">
          <Trash2 aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}

/** Galería: subir varias fotos (se redimensionan en el navegador), ordenar arrastrando y texto alternativo. */
export function GalleryEditor({ items, onChange, coverUrl, onCoverChange }: Props) {
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = Array.from(files);
    setBusy(list.length);
    const added: GalleryItem[] = [];
    for (const file of list) {
      try {
        const url = await uploadMedia(file, "experiences");
        added.push({ url, alt_en: "", alt_es: "", order: 0 });
      } catch (e) {
        setError(e instanceof Error ? e.message : "No se pudo subir una foto");
      }
      setBusy((n) => n - 1);
    }
    const next = [...items, ...added];
    onChange(next);
    if (!coverUrl && next[0]) onCoverChange(next[0].url);
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = items.findIndex((i) => i.url === active.id);
    const to = items.findIndex((i) => i.url === over.id);
    onChange(arrayMove(items, from, to));
  }

  return (
    <div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={items.map((i) => i.url)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-2">
            {items.map((item, index) => (
              <Row
                key={item.url}
                item={item}
                index={index}
                total={items.length}
                isCover={item.url === coverUrl}
                onUpdate={(patch) => onChange(items.map((it, i) => (i === index ? { ...it, ...patch } : it)))}
                onMove={(delta) => onChange(arrayMove(items, index, index + delta))}
                onRemove={() => {
                  const next = items.filter((_, i) => i !== index);
                  onChange(next);
                  if (item.url === coverUrl) onCoverChange(next[0]?.url ?? "");
                }}
                onCover={() => onCoverChange(item.url)}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <label className="tap mt-3 inline-flex cursor-pointer items-center gap-2 rounded-pill bg-mar px-4 text-sm font-semibold text-white hover:bg-mar-700 focus-within:outline focus-within:outline-3 focus-within:outline-mar">
        {busy > 0 ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <ImagePlus aria-hidden="true" className="h-4 w-4" />}
        {busy > 0 ? `Subiendo ${busy}…` : "Agregar fotos"}
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          disabled={busy > 0}
          onChange={(e) => {
            void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      <p className="mt-1 text-xs text-mar/75">Las fotos se achican en tu navegador antes de subirse. Arrastrá o usá las flechas para ordenar. La estrella elige la portada.</p>
      {error ? (
        <p role="alert" className="mt-1 text-sm font-semibold text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
