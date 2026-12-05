import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { quoteBooking } from "@/lib/pricing";
import { addDays, panamaNow, weekdayOf } from "@/lib/time";

/**
 * Tests de integración de la base: función create_pending_booking (cupos sin sobreventa,
 * anticipación, horarios, bloqueos, precio) y RLS. Requieren DATABASE_URL apuntando a un
 * Postgres con las migraciones aplicadas (npm run stack:start o `supabase start`).
 */
const DATABASE_URL = process.env.DATABASE_URL;
const run = DATABASE_URL ? describe : describe.skip;

run("base de datos: reservas", () => {
  const sql = postgres(DATABASE_URL ?? "", { max: 12, onnotice: () => {} });
  const providerId = crypto.randomUUID();
  const experienceId = crypto.randomUUID();
  const groupExperienceId = crypto.randomUUID();
  const suffix = Math.random().toString(36).slice(2, 8);
  const today = panamaNow().date;
  // Una fecha dentro de 10 días cuyo día de semana tenga horario (todos los días).
  const bookingDate = addDays(today, 6);
  const blackoutDate = addDays(today, 7);

  async function book(input: { experience?: string; date?: string; time?: string; people: number; email?: string }) {
    return sql.begin(async (tx) => {
      await tx.unsafe("set local role service_role");
      const rows = await tx`
        select * from public.create_pending_booking(
          ${input.experience ?? experienceId}::uuid, ${input.date ?? bookingDate}::date, ${input.time ?? "10:00"}::time,
          ${input.people}::integer, 'Test', ${input.email ?? "itest@example.com"}, '+50760000000', 'es')`;
      return rows[0];
    });
  }

  beforeAll(async () => {
    await sql`insert into public.providers (id, name, commission_pct) values (${providerId}, ${"itest " + suffix}, 18.5)`;
    await sql`
      insert into public.experiences (id, slug, provider_id, status, title_en, title_es, duration_minutes,
        pricing_mode, price_cents, min_people, max_people, capacity_per_departure, min_notice_hours)
      values
        (${experienceId}, ${"itest-" + suffix}, ${providerId}, 'published', 'IT', 'IT', 60, 'per_person', 1999, 1, 10, 3, 14),
        (${groupExperienceId}, ${"itest-group-" + suffix}, ${providerId}, 'published', 'IT', 'IT', 60, 'per_group', 7777, 1, 6, 6, 14)`;
    await sql`
      insert into public.experience_schedules (experience_id, weekdays, start_time, valid_from)
      values (${experienceId}, '{0,1,2,3,4,5,6}', '10:00', ${today}),
             (${groupExperienceId}, '{0,1,2,3,4,5,6}', '10:00', ${today})`;
    await sql`insert into public.experience_blackouts (experience_id, date, reason) values (${experienceId}, ${blackoutDate}, 'test')`;
  });

  afterAll(async () => {
    await sql`delete from public.bookings where provider_id = ${providerId}`;
    await sql`delete from public.experiences where provider_id = ${providerId}`;
    await sql`delete from public.providers where id = ${providerId}`;
    await sql.end();
  });

  it("calcula precio y comisión igual que pricing.ts", async () => {
    const booking = await book({ people: 2, email: "price@example.com" });
    const expected = quoteBooking({ pricingMode: "per_person", priceCents: 1999, people: 2, commissionPct: 18.5 });
    expect(booking.status).toBe("pending_payment");
    expect(booking.code).toMatch(/^BBL-[2-9A-HJ-NP-Z]{4}$/);
    expect(booking.total_cents).toBe(expected.totalCents);
    expect(booking.commission_cents).toBe(expected.commissionCents);
    expect(booking.provider_amount_cents).toBe(expected.providerAmountCents);
    expect(new Date(booking.expires_at).getTime()).toBeGreaterThan(Date.now() + 29 * 60_000);
    await sql`delete from public.bookings where id = ${booking.id}`;
  });

  it("precio por grupo no depende de la cantidad de personas", async () => {
    const booking = await book({ experience: groupExperienceId, people: 5, email: "group@example.com" });
    const expected = quoteBooking({ pricingMode: "per_group", priceCents: 7777, people: 5, commissionPct: 18.5 });
    expect(booking.total_cents).toBe(7777);
    expect(booking.commission_cents).toBe(expected.commissionCents);
    await sql`delete from public.bookings where id = ${booking.id}`;
  });

  it("no hay sobreventa: 10 reservas simultáneas de 1 persona con cupo 3 → solo 3 entran", async () => {
    const attempts = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) => book({ people: 1, email: `race${i}@example.com` })),
    );
    const ok = attempts.filter((a) => a.status === "fulfilled");
    const failed = attempts.filter((a) => a.status === "rejected") as PromiseRejectedResult[];
    expect(ok).toHaveLength(3);
    expect(failed).toHaveLength(7);
    for (const f of failed) expect(String(f.reason?.message)).toContain("BBL:NO_CAPACITY");
    const [{ taken }] = await sql`
      select coalesce(sum(people), 0)::int as taken from public.bookings
      where experience_id = ${experienceId} and date = ${bookingDate} and status = 'pending_payment'`;
    expect(taken).toBe(3);
    await sql`delete from public.bookings where experience_id = ${experienceId}`;
  });

  it("dos personas no pueden tomar el último lugar a la vez", async () => {
    await book({ people: 2, email: "first@example.com" }); // queda 1 lugar
    const [a, b] = await Promise.allSettled([
      book({ people: 1, email: "a@example.com" }),
      book({ people: 1, email: "b@example.com" }),
    ]);
    expect([a.status, b.status].sort()).toEqual(["fulfilled", "rejected"]);
    await sql`delete from public.bookings where experience_id = ${experienceId}`;
  });

  it("las reservas pending_payment vencidas liberan el cupo", async () => {
    const booking = await book({ people: 3, email: "expired@example.com" });
    await expect(book({ people: 1 })).rejects.toThrow(/NO_CAPACITY/);
    await sql`update public.bookings set expires_at = now() - interval '1 minute' where id = ${booking.id}`;
    const next = await book({ people: 1, email: "after@example.com" });
    expect(next.status).toBe("pending_payment");
    await sql`delete from public.bookings where experience_id = ${experienceId}`;
  });

  it("respeta anticipación mínima, bloqueos, horarios, rango de personas y horizonte", async () => {
    await expect(book({ people: 1, date: today })).rejects.toThrow(/MIN_NOTICE/);
    await expect(book({ people: 1, date: blackoutDate })).rejects.toThrow(/BLACKOUT/);
    await expect(book({ people: 1, time: "11:00" })).rejects.toThrow(/NO_SCHEDULE/);
    await expect(book({ people: 11 })).rejects.toThrow(/INVALID_PEOPLE/);
    await expect(book({ people: 1, date: addDays(today, 121) })).rejects.toThrow(/TOO_FAR/);
    expect(weekdayOf(bookingDate)).toBeGreaterThanOrEqual(0);
  });

  it("no reserva experiencias en borrador", async () => {
    await sql`update public.experiences set status = 'draft' where id = ${experienceId}`;
    await expect(book({ people: 1 })).rejects.toThrow(/EXPERIENCE_NOT_AVAILABLE/);
    await sql`update public.experiences set status = 'published' where id = ${experienceId}`;
  });

  it("RLS: el público no lee reservas ni proveedores ni borradores", async () => {
    await sql`update public.experiences set status = 'draft' where id = ${groupExperienceId}`;
    const result = await sql.begin(async (tx) => {
      await tx.unsafe("set local role anon");
      const visible = await tx`select id from public.experiences where id = ${groupExperienceId}`;
      let bookingsError = "";
      try {
        await tx.savepoint(async (sp) => {
          await sp`select * from public.bookings limit 1`;
        });
      } catch (error) {
        bookingsError = (error as Error).message;
      }
      let providersError = "";
      try {
        await tx.savepoint(async (sp) => {
          await sp`select * from public.providers limit 1`;
        });
      } catch (error) {
        providersError = (error as Error).message;
      }
      return { visible: visible.length, bookingsError, providersError };
    });
    expect(result.visible).toBe(0);
    expect(result.bookingsError).toMatch(/permission denied/);
    expect(result.providersError).toMatch(/permission denied/);
    await sql`update public.experiences set status = 'published' where id = ${groupExperienceId}`;
  });

  it("liquidación: suma lo que corresponde al proveedor y vincula las reservas", async () => {
    const b1 = await book({ people: 1, email: "p1@example.com" });
    const b2 = await book({ people: 2, email: "p2@example.com" });
    await sql`update public.bookings set status = 'confirmed' where id in (${b1.id}, ${b2.id})`;
    const payout = await sql.begin(async (tx) => {
      await tx.unsafe("set local role service_role");
      const rows = await tx`
        select * from public.mark_payout_paid(${providerId}::uuid, ${today}::date, ${bookingDate}::date,
          array[${b1.id}, ${b2.id}]::uuid[], 'REF-1', null, 'test')`;
      return rows[0];
    });
    expect(payout.amount_cents).toBe(b1.provider_amount_cents + b2.provider_amount_cents);
    const linked = await sql`select count(*)::int as n from public.bookings where payout_id = ${payout.id}`;
    expect(linked[0].n).toBe(2);
    await expect(
      sql.begin(async (tx) => {
        await tx.unsafe("set local role service_role");
        await tx`select * from public.mark_payout_paid(${providerId}::uuid, ${today}::date, ${bookingDate}::date, array[${b1.id}]::uuid[], null, null, 'test')`;
      }),
    ).rejects.toThrow(/NOTHING_TO_PAY/);
    await sql`delete from public.bookings where provider_id = ${providerId}`;
    await sql`delete from public.payouts where id = ${payout.id}`;
  });
});
