"use client";

import { MailCheck } from "lucide-react";
import { useActionState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { requestMagicLink, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(requestMagicLink, { status: "idle" });

  if (state.status === "sent") {
    return (
      <div role="status" className="mt-6 flex items-start gap-3 rounded-2xl bg-laguna/60 p-4">
        <MailCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          Si <strong>{state.email}</strong> tiene acceso, en unos segundos te llega el link para entrar. Revisá también spam.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="email" className="text-sm font-semibold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="mt-1.5 block w-full rounded-2xl border border-mar/25 px-4 py-3"
        />
      </div>
      {state.status === "error" ? (
        <p role="alert" className="text-sm font-semibold text-error">
          {state.message}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className={buttonClasses("primary", "lg", "w-full")}>
        {pending ? "Enviando…" : "Enviarme el link"}
      </button>
    </form>
  );
}
