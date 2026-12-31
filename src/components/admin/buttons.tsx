"use client";

import { AlertDialog } from "radix-ui";
import { useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "@/components/ui/button";

/** Botón de envío con estado "procesando". */
export function SubmitButton({
  children,
  pendingText = "Guardando…",
  variant = "dark",
  size = "md",
  className = "",
  name,
  value,
}: {
  children: ReactNode;
  pendingText?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={buttonClasses(variant, size, className)}>
      {pending ? pendingText : children}
    </button>
  );
}

/**
 * Botón que pide confirmación antes de enviar su formulario (acciones irreversibles,
 * como "Cancelar y devolver").
 */
export function ConfirmSubmit({
  children,
  title,
  description,
  confirmText = "Sí, continuar",
  cancelText = "Volver",
  variant = "danger",
  size = "md",
  className = "",
}: {
  children: ReactNode;
  title: string;
  description: ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const { pending } = useFormStatus();
  return (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      <AlertDialog.Trigger asChild>
        <button type="button" disabled={pending} className={buttonClasses(variant, size, className)}>
          {pending ? "Procesando…" : children}
        </button>
      </AlertDialog.Trigger>
      {/* Ancla para encontrar el formulario que se envía al confirmar */}
      <span ref={ref} hidden />
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-mar-900/50" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(92vw,460px)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-float">
          <AlertDialog.Title className="text-xl font-extrabold">{title}</AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-2 text-mar/80">{description}</div>
          </AlertDialog.Description>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <AlertDialog.Cancel className={buttonClasses("ghost", "md")}>{cancelText}</AlertDialog.Cancel>
            <AlertDialog.Action
              className={buttonClasses(variant, "md")}
              onClick={() => {
                ref.current?.closest("form")?.requestSubmit();
              }}
            >
              {confirmText}
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
