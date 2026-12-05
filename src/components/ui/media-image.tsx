import Image, { type ImageProps } from "next/image";
import { shouldSkipOptimization } from "@/lib/content/experiences";

/**
 * next/image con un detalle: los SVG locales (placeholders) se sirven sin optimizar.
 * Fotos reales (Supabase Storage) se optimizan a AVIF/WebP y cargan en diferido.
 */
export function MediaImage({ src, alt, unoptimized, ...props }: ImageProps & { src: string }) {
  return <Image src={src} alt={alt} unoptimized={unoptimized || shouldSkipOptimization(src)} {...props} />;
}
