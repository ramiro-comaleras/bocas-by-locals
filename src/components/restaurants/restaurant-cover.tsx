import { UtensilsCrossed } from "lucide-react";
import { MediaImage } from "@/components/ui/media-image";

/** Foto del restaurante. Sin foto todavía, un fondo de marca con cubiertos (nunca una foto ajena). */
export function RestaurantCover({ src, name, sizes, priority = false }: { src: string | null; name: string; sizes: string; priority?: boolean }) {
  return src ? (
    <MediaImage src={src} alt={name} fill priority={priority} sizes={sizes} className="object-cover" />
  ) : (
    <div className="flex h-full items-center justify-center bg-laguna">
      <UtensilsCrossed aria-hidden="true" className="h-16 w-16 text-mar/70" strokeWidth={1.5} />
    </div>
  );
}
