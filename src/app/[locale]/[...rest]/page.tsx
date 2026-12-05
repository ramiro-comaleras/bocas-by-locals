import { notFound } from "next/navigation";

// Cualquier ruta desconocida dentro de /en o /es muestra el 404 de la marca.
export default function CatchAll() {
  notFound();
}
