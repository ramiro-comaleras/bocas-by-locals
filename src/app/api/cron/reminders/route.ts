import { runCron } from "@/lib/cron/auth";
import { sendDayBeforeReminders } from "@/lib/cron/jobs";
import { sendTableReminders } from "@/lib/restaurants/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export function GET(request: Request) {
  return runCron(request, () => sendDayBeforeReminders(), () => sendTableReminders());
}
