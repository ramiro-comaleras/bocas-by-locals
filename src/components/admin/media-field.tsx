"use client";

import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { useId, useState } from "react";
import { uploadMedia } from "@/lib/client/upload";
import { hintClass, inputClass, labelClass } from "./ui";

/** Un archivo (foto o video) con vista previa, subida y opción de pegar un link. */
export function MediaField({
  label,
  value,
  onChange,
  kind,
  folder,
  hint,
  error,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  kind: "image" | "video";
  folder: "experiences" | "restaurants" | "hero" | "site";
  hint?: string;
  error?: string;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setUploadError(null);
    try {
      onChange(await uploadMedia(file, folder));
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "No se pudo subir");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className={labelClass} id={`${id}-label`}>
        {label}
      </p>
      <div className="mt-2 flex flex-wrap items-start gap-4">
        <div className="flex h-28 w-44 items-center justify-center overflow-hidden rounded-xl bg-arena-50 ring-1 ring-mar/10">
          {value ? (
            kind === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element -- miniatura del panel
              <img src={value} alt="" className="h-full w-full object-cover" />
            ) : (
              <video src={value} className="h-full w-full object-cover" muted preload="metadata" />
            )
          ) : (
            <ImagePlus aria-hidden="true" className="h-8 w-8 text-mar/40" />
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label className="tap inline-flex cursor-pointer items-center gap-2 rounded-pill bg-mar px-4 text-sm font-semibold text-white hover:bg-mar-700 focus-within:outline focus-within:outline-3 focus-within:outline-mar">
            {busy ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Upload aria-hidden="true" className="h-4 w-4" />}
            {busy ? "Subiendo…" : value ? "Cambiar archivo" : "Subir archivo"}
            <input
              type="file"
              className="sr-only"
              accept={kind === "image" ? "image/jpeg,image/png,image/webp,image/avif" : "video/mp4,video/webm,video/quicktime"}
              aria-labelledby={`${id}-label`}
              disabled={busy}
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {value ? (
            <button type="button" onClick={() => onChange("")} className="tap inline-flex items-center gap-2 rounded-pill px-3 text-sm font-semibold text-error hover:bg-error-soft">
              <Trash2 aria-hidden="true" className="h-4 w-4" /> Quitar
            </button>
          ) : null}
        </div>
      </div>
      <label className="mt-2 block">
        <span className="sr-only">{label}: link</span>
        <input value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} placeholder="…o pegá un link (https://...)" />
      </label>
      {hint ? <p className={hintClass}>{hint}</p> : null}
      {uploadError || error ? (
        <p role="alert" className="mt-1 text-sm font-semibold text-error">
          {uploadError ?? error}
        </p>
      ) : null}
    </div>
  );
}
