import type { Metadata, Viewport } from "next";
import { fontVariables } from "../fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "Panel · Bocas by Locals", template: "%s · Panel Bocas by Locals" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0B3C49", width: "device-width", initialScale: 1 };

/** Raíz del panel de administración (solo español). */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="es" className={fontVariables}>
      <body className="min-h-dvh bg-[#F4F8F7] text-mar">{children}</body>
    </html>
  );
}
