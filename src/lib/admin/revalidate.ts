import "server-only";
import { revalidatePath } from "next/cache";

/** Después de cambiar contenido en el panel: regenerar todo el sitio público (es chico). */
export function revalidatePublicSite() {
  revalidatePath("/[locale]", "layout");
  revalidatePath("/sitemap.xml");
}
