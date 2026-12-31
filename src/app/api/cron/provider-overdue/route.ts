import { runCron } from "@/lib/cron/auth";
import { alertOverdueConfirmations } from "@/lib/cron/jobs";
import { alertOverdueTables } from "@/lib/restaurants/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export function GET(request: Request) {
  return runCron(request, () => alertOverdueConfirmations(), () => alertOverdueTables());
}
