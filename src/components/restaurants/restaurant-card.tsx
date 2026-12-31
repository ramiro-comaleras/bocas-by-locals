import { MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { PublicRestaurant } from "@/lib/restaurants/queries";
import { RestaurantCover } from "./restaurant-cover";

export function RestaurantCard({
  restaurant,
  cta,
  priority = false,
  headingLevel: Heading = "h3",
}: {
  restaurant: PublicRestaurant;
  cta: string;
  priority?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-laguna">
        <div className="h-full transition-transform duration-700 ease-(--ease-soft) group-hover:scale-[1.04]">
          <RestaurantCover
            src={restaurant.cover}
            name={restaurant.name}
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          />
        </div>
      </div>
      <Heading className="mt-4 text-xl md:text-2xl">
        <Link
          href={`/restaurants/${restaurant.slug}`}
          className="rounded-sm after:absolute after:inset-0 after:rounded-card after:content-['']"
        >
          {restaurant.name}
        </Link>
      </Heading>
      <p className="mt-1 text-mar/80">{restaurant.cuisine}</p>
      <div className="mt-3 flex flex-1 items-end justify-between gap-3 text-sm">
        <p className="inline-flex items-center gap-1.5 text-mar/75">
          <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-palmera" />
          {restaurant.zone}
        </p>
        <span aria-hidden="true" className="shrink-0 font-semibold text-palmera underline-offset-4 group-hover:underline">
          {cta}
        </span>
      </div>
    </article>
  );
}
