import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { SubmitButton } from "@/components/admin/buttons";
import { EventHistory } from "@/components/admin/event-history";
import { RestaurantForm } from "@/components/admin/restaurant-form";
import { Card, Flash, PageTitle, StatusBadge } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/auth";
import { parseHours } from "@/lib/restaurants/hours";
import { RESTAURANT_LABEL_ES, type RestaurantStatus } from "@/lib/restaurants/status";
import { createAdminClient } from "@/lib/supabase/admin";
import { setRestaurantStatus } from "../actions";

export const metadata: Metadata = { title: "Restaurante" };

export default async function RestaurantAdminPage({ params, searchParams }: PageProps<"/admin/restaurantes/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { ok, error } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const supabase = createAdminClient();
  const { data: restaurant } = await supabase.from("restaurants").select("*").eq("id", id).maybeSingle();
  if (!restaurant) notFound();
  const { data: events } = await supabase
    .from("restaurant_events")
    .select("*")
    .eq("restaurant_id", id)
    .is("reservation_id", null)
    .order("created_at", { ascending: false })
    .limit(50);

  const status = restaurant.status as RestaurantStatus;
  const actions: { status: RestaurantStatus; label: string; variant: "primary" | "outline" | "ghost" }[] = [
    { status: "published", label: status === "pending" ? "Publicar" : "Volver a publicar", variant: "primary" },
    { status: "paused", label: "Pausar", variant: "outline" },
    { status: "rejected", label: "Rechazar", variant: "ghost" },
  ];
  const offered = { pending: ["published", "rejected"], published: ["paused"], paused: ["published", "rejected"], rejected: ["published"] }[status];

  return (
    <>
      <Link href="/admin/restaurantes" className="tap -ml-2 mb-2 inline-flex items-center gap-2 rounded-lg px-2 text-sm font-semibold text-mar/75 hover:text-mar">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Restaurantes
      </Link>
      <PageTitle
        title={restaurant.name}
        description={<StatusBadge status={status} label={RESTAURANT_LABEL_ES[status]} />}
        actions={
          <>
            {status === "published" ? (
              <Link href={`/es/restaurants/${restaurant.slug}`} target="_blank" className={buttonClasses("ghost", "sm")}>
                Ver en el sitio
              </Link>
            ) : null}
            <Link href={`/admin/mesas?restaurant=${id}`} className={buttonClasses("ghost", "sm")}>
              Ver sus mesas
            </Link>
            {actions
              .filter((action) => offered.includes(action.status))
              .map((action) => (
                <form key={action.status} action={setRestaurantStatus}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="status" value={action.status} />
                  <SubmitButton variant={action.variant} size="sm">
                    {action.label}
                  </SubmitButton>
                </form>
              ))}
          </>
        }
      />
      <Flash ok={ok} error={error} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <RestaurantForm key={restaurant.updated_at} restaurant={restaurant} hours={parseHours(restaurant.hours)} />
        <Card title="Historial" className="h-fit">
          <EventHistory events={events ?? []} />
        </Card>
      </div>
    </>
  );
}
