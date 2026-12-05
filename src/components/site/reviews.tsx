import { Star } from "lucide-react";

export type Review = {
  id: string;
  author: string;
  rating: number; // 1 a 5
  text: string;
  experienceTitle?: string;
  date?: string;
};

/**
 * Bloque de reseñas. Construido pero OCULTO mientras no haya reseñas reales:
 * con una lista vacía no renderiza nada. (Las reseñas llegan en la Fase 2.)
 * Nunca cargar reseñas inventadas.
 */
export function Reviews({ reviews, title }: { reviews: Review[]; title: string }) {
  if (reviews.length === 0) return null;
  return (
    <section aria-labelledby="reviews-title" className="py-20">
      <div className="container-page">
        <h2 id="reviews-title" className="text-3xl md:text-4xl">
          {title}
        </h2>
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {reviews.map((review) => (
            <li key={review.id} className="rounded-card bg-arena-50 p-6">
              <p className="flex gap-0.5" aria-label={`${review.rating}/5`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    aria-hidden="true"
                    className={`h-4 w-4 ${i < review.rating ? "fill-coral text-coral" : "text-mar/30"}`}
                  />
                ))}
              </p>
              <blockquote className="mt-3 leading-relaxed">{review.text}</blockquote>
              <p className="mt-4 text-sm font-semibold">{review.author}</p>
              {review.experienceTitle ? <p className="text-sm text-mar/70">{review.experienceTitle}</p> : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
