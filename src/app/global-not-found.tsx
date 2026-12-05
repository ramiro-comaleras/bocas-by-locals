import type { Metadata } from "next";
import Link from "next/link";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "404 · Bocas by Locals",
};

// 404 para URLs que no pasan por el ruteo de idiomas (p. ej. /api/inexistente).
export default function GlobalNotFound() {
  return (
    <html lang="en" className={fontVariables}>
      <body className="flex min-h-dvh items-center justify-center bg-arena-50 p-6 text-center">
        <main>
          <p className="font-display text-7xl font-extrabold text-turquesa" aria-hidden="true">
            404
          </p>
          <h1 className="mt-2 text-3xl">This page drifted out to sea</h1>
          <p className="mt-2 text-mar/80">Esta página se fue mar adentro.</p>
          <p className="mt-8 flex justify-center gap-3">
            <Link className="tap inline-flex items-center rounded-pill bg-coral px-6 font-semibold text-mar" href="/en">
              Home
            </Link>
            <Link className="tap inline-flex items-center rounded-pill border-2 border-mar px-6 font-semibold" href="/es">
              Inicio
            </Link>
          </p>
        </main>
      </body>
    </html>
  );
}
