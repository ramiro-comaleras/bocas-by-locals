import { NextResponse } from "next/server";
import { getTableAvailability } from "@/lib/restaurants/queries";

export const dynamic = "force-dynamic";

/** GET /api/tables/[slug] → días y horarios con lugar (sin datos personales). */
export async function GET(_request: Request, { params }: RouteContext<"/api/tables/[slug]">) {
  const { slug } = await params;
  try {
    const days = await getTableAvailability(slug);
    if (!days) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ days }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    console.error("[tables]", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
