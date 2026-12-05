"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * Video de fondo del hero. Silenciado, en loop y con portada.
 * Si el visitante pidió menos movimiento (prefers-reduced-motion), no se reproduce solo.
 * Tiene un botón de pausa (WCAG 2.2.2).
 */
export function HeroVideo({
  src,
  poster,
  label,
  playLabel,
  pauseLabel,
}: {
  src: string;
  poster?: string;
  label: string;
  playLabel: string;
  pauseLabel: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) {
      video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  }, []);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) {
      void video.play().then(() => setPlaying(true));
    } else {
      video.pause();
      setPlaying(false);
    }
  };

  return (
    <>
      <video
        ref={ref}
        className="h-full w-full object-cover"
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={label}
      />
      <button
        type="button"
        onClick={toggle}
        className="tap absolute right-4 bottom-20 z-10 inline-flex items-center justify-center rounded-full bg-mar-900/60 text-white backdrop-blur hover:bg-mar-900/80 md:bottom-24"
        aria-label={playing ? pauseLabel : playLabel}
      >
        {playing ? <Pause aria-hidden="true" className="h-5 w-5" /> : <Play aria-hidden="true" className="h-5 w-5" />}
      </button>
    </>
  );
}
