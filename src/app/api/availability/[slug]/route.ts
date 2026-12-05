import { NextResponse } from "next/server";
import { getExperienceAvailability } from "@/lib/bookings/availability-service";

export const dynamic = "force-dynamic";

/** GET /api/availability/[slug] → fechas y horarios con cupo (sin datos personales). */
export async function GET(_request: Request, { params }: RouteContext<"/api/availability/[slug]">) {
  const { slug } = await params;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  try {
    const result = await getExperienceAvailability(slug);
    if (!result) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json(
      { days: result.days },
      { headers: { "Cache-Control": "private, no-store, max-age=0" } },
    );
  } catch (error) {
    console.error("[availability]", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
