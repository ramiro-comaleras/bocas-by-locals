import type { Metadata, Viewport } from "next";
import { fontVariables } from "../fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: "Responder pedido de mesa · Bocas by Locals",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const viewport: Viewport = { themeColor: "#0B3C49", width: "device-width", initialScale: 1 };

/** Layout mínimo (en español) para la página del restaurante. */
export default function RestaurantLayout({ children }: LayoutProps<"/r">) {
  return (
    <html lang="es" className={fontVariables}>
      <body className="min-h-dvh bg-arena-50">{children}</body>
    </html>
  );
}
