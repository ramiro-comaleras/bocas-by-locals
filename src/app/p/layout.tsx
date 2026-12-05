import type { Metadata, Viewport } from "next";
import { fontVariables } from "../fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: "Confirmar reserva · Bocas by Locals",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0B3C49", width: "device-width", initialScale: 1 };

/** Layout mínimo (en español) para la página del proveedor. */
export default function ProviderLayout({ children }: LayoutProps<"/p">) {
  return (
    <html lang="es" className={fontVariables}>
      <body className="min-h-dvh bg-arena-50">{children}</body>
    </html>
  );
}
