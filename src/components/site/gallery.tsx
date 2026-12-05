"use client";

import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useCallback, useState } from "react";
import { MediaImage } from "@/components/ui/media-image";
import type { LocalizedImage } from "@/lib/content/experiences";

/** Galería con lightbox accesible (teclado: flechas, Escape). */
export function Gallery({ images, title }: { images: LocalizedImage[]; title: string }) {
  const t = useTranslations("experience");
  const tCommon = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const total = images.length;

  const go = useCallback((delta: number) => setIndex((i) => (i + delta + total) % total), [total]);

  if (total === 0) return null;
  const [first, ...rest] = images;
  const thumbs = rest.slice(0, 4);

  const openAt = (i: number) => {
    setIndex(i);
    setOpen(true);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <div className={`grid gap-2 md:gap-3 ${thumbs.length > 0 ? "md:grid-cols-[2fr_1fr]" : ""}`}>
        <button
          type="button"
          onClick={() => openAt(0)}
          className="group relative block aspect-[4/3] overflow-hidden rounded-card bg-laguna md:aspect-auto md:min-h-[420px]"
          aria-label={t("openPhoto", { n: 1, total })}
        >
          <MediaImage
            src={first.url}
            alt={first.alt}
            fill
            priority
            fetchPriority="high"
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.02]"
          />
          {total > 1 ? (
            <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-pill bg-white/95 px-3 py-1.5 text-sm font-semibold text-mar md:hidden">
              <Images aria-hidden="true" className="h-4 w-4" /> {total}
            </span>
          ) : null}
        </button>
        {thumbs.length > 0 ? (
          <div className="hidden grid-cols-2 gap-3 md:grid">
            {thumbs.map((image, i) => (
              <button
                key={image.url + i}
                type="button"
                onClick={() => openAt(i + 1)}
                className="group relative aspect-square overflow-hidden rounded-2xl bg-laguna"
                aria-label={t("openPhoto", { n: i + 2, total })}
              >
                <MediaImage
                  src={image.url}
                  alt={image.alt}
                  fill
                  sizes="20vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
                {i === thumbs.length - 1 && total > 5 ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-mar/55 font-display text-2xl font-extrabold text-white">
                    +{total - 5}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-mar-900/95" />
        <Dialog.Content
          className="fixed inset-0 z-50 flex flex-col focus:outline-none"
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") go(1);
            if (event.key === "ArrowLeft") go(-1);
          }}
        >
          <div className="on-dark flex items-center justify-between p-4 text-white">
            <Dialog.Title className="truncate pr-4 font-display text-lg font-extrabold">{title}</Dialog.Title>
            <Dialog.Description className="sr-only">{t("gallery")}</Dialog.Description>
            <Dialog.Close
              className="tap inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              aria-label={tCommon("close")}
            >
              <X aria-hidden="true" className="h-6 w-6" />
            </Dialog.Close>
          </div>
          <div className="relative flex-1">
            <MediaImage
              key={images[index].url + index}
              src={images[index].url}
              alt={images[index].alt}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
          <div className="on-dark flex items-center justify-center gap-6 p-4 text-white">
            <button
              type="button"
              onClick={() => go(-1)}
              className="tap inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              aria-label={t("prevPhoto")}
              disabled={total < 2}
            >
              <ChevronLeft aria-hidden="true" className="h-6 w-6" />
            </button>
            <p aria-live="polite" className="min-w-24 text-center text-sm">
              {t("photoOf", { n: index + 1, total })}
            </p>
            <button
              type="button"
              onClick={() => go(1)}
              className="tap inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              aria-label={t("nextPhoto")}
              disabled={total < 2}
            >
              <ChevronRight aria-hidden="true" className="h-6 w-6" />
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
