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

/** Corre los trabajos en orden. Si uno falla, los demás corren igual y la respuesta es 500. */
export async function runCron(request: Request, ...jobs: (() => Promise<JobResult>)[]) {
  if (!isAuthorizedCron(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const results: JobResult[] = [];
  const errors: string[] = [];
  for (const job of jobs) {
    try {
      results.push(await job());
    } catch (error) {
      console.error("[cron]", error);
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }
  return NextResponse.json({ ok: errors.length === 0, results, ...(errors.length ? { errors } : {}) }, { status: errors.length ? 500 : 200 });
}
