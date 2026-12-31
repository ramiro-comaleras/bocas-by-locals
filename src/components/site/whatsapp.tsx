"use client";

import { useTranslations } from "next-intl";
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "@/i18n/navigation";

/**
 * Botón flotante de WhatsApp con mensaje precargado según la página.
 * Las páginas pueden "anunciar" un tema (experiencia o código de reserva) con <WhatsAppTopic />.
 */

type Topic = { kind: "experience" | "restaurant"; title: string } | { kind: "booking"; code?: string } | null;

let currentTopic: Topic = null;
const listeners = new Set<() => void>();

function setTopic(topic: Topic) {
  currentTopic = topic;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function WhatsAppTopic({ topic }: { topic: Exclude<Topic, null> }) {
  const key = JSON.stringify(topic);
  useEffect(() => {
    setTopic(JSON.parse(key) as Topic);
    return () => setTopic(null);
  }, [key]);
  return null;
}

export function waLink(number: string, message: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function WhatsAppIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z" />
    </svg>
  );
}

export function WhatsAppFloatingButton({ number }: { number: string }) {
  const t = useTranslations("whatsapp");
  const pathname = usePathname();
  const topic = useSyncExternalStore(subscribe, () => currentTopic, () => null);

  if (!number) return null;

  let message = t("default");
  if (topic?.kind === "experience") message = t("experience", { title: topic.title });
  else if (topic?.kind === "restaurant") message = t("restaurant", { title: topic.title });
  else if (topic?.kind === "booking") message = topic.code ? t("bookingCode", { code: topic.code }) : t("booking");
  else if (pathname.startsWith("/book") || pathname.startsWith("/checkout")) message = t("booking");

  const hideOnMobile = pathname.startsWith("/experiences/") || pathname.startsWith("/restaurants/") || pathname.startsWith("/book/");

  return (
    <a
      href={waLink(number, message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("label")}
      className={`fixed right-4 bottom-4 z-30 h-14 w-14 items-center justify-center rounded-full bg-palmera text-white shadow-float transition-transform hover:scale-105 md:right-6 md:bottom-6 ${
        hideOnMobile ? "hidden md:inline-flex" : "inline-flex"
      }`}
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
