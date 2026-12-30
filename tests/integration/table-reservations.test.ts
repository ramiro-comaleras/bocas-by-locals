import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, panamaNow } from "@/lib/time";

/** create_table_reservation (cupo por horario, reglas) y RLS de restaurantes. Requiere DATABASE_URL. */
const DATABASE_URL = process.env.DATABASE_URL;
const run = DATABASE_URL ? describe : describe.skip;

run("base de datos: mesas", () => {
  const sql = postgres(DATABASE_URL ?? "", { max: 12, onnotice: () => {} });
  const id = crypto.randomUUID();
  const slug = `itest-rest-${Math.random().toString(36).slice(2, 8)}`;
  const day = addDays(panamaNow().date, 5);
  const closed = addDays(panamaNow().date, 6);

  const reserve = (input: { date?: string; time?: string; people?: number; email?: string } = {}) =>
    sql.begin(async (tx) => {
      await tx.unsafe("set local role service_role");
      const [row] = await tx`
        select * from public.create_table_reservation(
          ${id}::uuid, ${input.date ?? day}::date, ${input.time ?? "18:30"}::time, ${input.people ?? 2}::integer,
          'Test', ${input.email ?? `${crypto.randomUUID()}@example.com`}, '+50760000000', 'es')`;
      return row;
    });

  beforeAll(async () => {
    await sql`
      insert into public.restaurants (id, slug, status, name, hours, blackout_dates, seats_per_slot, max_party, contact_name, whatsapp, email)
      values (${id}, ${slug}, 'published', 'itest', ${sql.json([{ weekdays: [0, 1, 2, 3, 4, 5, 6], from: "18:00", to: "20:00" }])},
        array[${closed}::date], 6, 4, 'Privado', '+50760000000', 'privado@example.com')`;
  });

  afterAll(async () => {
    await sql`delete from public.table_reservations where restaurant_id = ${id}`;
    await sql`delete from public.restaurants where id = ${id}`;
    await sql.end();
  });

  it("nace pendiente, nunca confirmada, y queda en el historial", async () => {
    const row = await reserve({ time: "20:00" });
    expect(row.status).toBe("pending");
    expect(row.code).toMatch(/^MESA-[2-9A-HJ-NP-Z]{5}$/);
    const events = await sql`select type from public.restaurant_events where reservation_id = ${row.id}`;
    expect(events.map((e) => e.type)).toEqual(["created"]);
  });

  it("no se pasa del cupo con 10 pedidos simultáneos", async () => {
    const results = await Promise.allSettled(Array.from({ length: 10 }, () => reserve({ people: 2 })));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    expect(rejected.every((r) => String(r.reason).includes("BBL:NO_CAPACITY"))).toBe(true);
  });

  it("rechaza horarios fuera de turno, días cerrados, grupos grandes y pedidos repetidos", async () => {
    await expect(reserve({ time: "18:10" })).rejects.toThrow("BBL:NO_SCHEDULE");
    await expect(reserve({ time: "21:00" })).rejects.toThrow("BBL:NO_SCHEDULE");
    await expect(reserve({ date: closed })).rejects.toThrow("BBL:NO_SCHEDULE");
    await expect(reserve({ people: 5 })).rejects.toThrow("BBL:INVALID_PEOPLE");
    await expect(reserve({ date: addDays(panamaNow().date, 61) })).rejects.toThrow("BBL:TOO_FAR");
    await expect(reserve({ date: addDays(panamaNow().date, -1) })).rejects.toThrow("BBL:MIN_NOTICE");
    await reserve({ time: "19:00", email: "repetido@example.com" });
    await expect(reserve({ time: "19:00", email: "Repetido@example.com" })).rejects.toThrow("BBL:DUPLICATE");
  });

  it("el público ve la ficha publicada pero no el contacto, las reservas ni los pendientes", async () => {
    const asAnon = (query: string) =>
      sql.begin(async (tx) => {
        await tx.unsafe("set local role anon");
        return tx.unsafe(query);
      });
    expect(await asAnon(`select name from public.restaurants where id = '${id}'`)).toHaveLength(1);
    await expect(asAnon("select email from public.restaurants")).rejects.toThrow(/permission denied/);
    await expect(asAnon("select id from public.table_reservations")).rejects.toThrow(/permission denied/);
    await expect(asAnon("select id from public.restaurant_events")).rejects.toThrow(/permission denied/);
    await sql`update public.restaurants set status = 'pending' where id = ${id}`;
    expect(await asAnon(`select name from public.restaurants where id = '${id}'`)).toHaveLength(0);
    await expect(reserve()).rejects.toThrow("BBL:RESTAURANT_NOT_AVAILABLE");
  });
});
