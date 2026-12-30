import { runCron } from "@/lib/cron/auth";
import { completePastBookings } from "@/lib/cron/jobs";
import { closePastTables } from "@/lib/restaurants/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export function GET(request: Request) {
  return runCron(request, () => completePastBookings(), () => closePastTables());
}
