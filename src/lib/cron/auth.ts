import "server-only";
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";
import type { JobResult } from "./jobs";

/** Vercel Cron manda "Authorization: Bearer <CRON_SECRET>". Sin secreto configurado, no corre. */
export function isAuthorizedCron(request: Request): boolean {
  const secret = serverEnv.cronSecret();
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export async function runCron(request: Request, job: () => Promise<JobResult>) {
  if (!isAuthorizedCron(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const result = await job();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("[cron]", error);
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}
