-- =====================================================================
-- Restaurantes y reservas de mesa.
--
-- El restaurante se inscribe solo (gratis) y queda 'pending' hasta que una admin lo publica.
-- La reserva de mesa no tiene pago: nace 'pending' y solo queda 'confirmed' cuando el
-- restaurante dice que sí. Va aparte de `bookings`, que siempre lleva precio, comisión y Stripe.
-- =====================================================================

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120 and slug <> 'join'),
  status text not null default 'pending' check (status in ('pending', 'published', 'paused', 'rejected')),

  -- Público
  name text not null check (char_length(name) between 1 and 160),
  cuisine text not null default '' check (char_length(cuisine) <= 80),
  zone text not null default '' check (char_length(zone) <= 80),
  address text not null default '' check (char_length(address) <= 300),
  map_url text check (map_url is null or map_url ~ '^https?://'),
  description_en text not null default '' check (char_length(description_en) <= 3000),
  description_es text not null default '' check (char_length(description_es) <= 3000),
  instagram text check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  cover_image_url text,
  sort_order integer not null default 0,

  -- Reglas de reserva
  -- [{ "weekdays": [1,2,3], "from": "18:00", "to": "21:30" }] · from/to = primera y última reserva.
  hours jsonb not null default '[]'::jsonb check (jsonb_typeof(hours) = 'array'),
  blackout_dates date[] not null default '{}',
  slot_minutes integer not null default 30 check (slot_minutes in (15, 30, 60)),
  seats_per_slot integer not null check (seats_per_slot between 1 and 500), -- personas por horario
  max_party integer not null default 8 check (max_party between 1 and 50),
  min_notice_hours integer not null default 3 check (min_notice_hours between 0 and 168),

  -- Privado (anon no tiene permiso sobre estas columnas)
  contact_name text not null check (char_length(contact_name) between 1 and 200),
  whatsapp text not null check (whatsapp ~ '^\+[1-9][0-9]{6,14}$'),
  email text not null check (char_length(email) between 3 and 320),
  internal_notes text,
  terms_accepted_at timestamptz,
  published_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index restaurants_status_idx on public.restaurants (status, sort_order);

create trigger restaurants_set_updated_at before update on public.restaurants
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Reservas de mesa: pending → confirmed → completed | no_show
-- Salidas: declined (no hay lugar), cancelled, expired (pasó la hora sin respuesta)
-- ---------------------------------------------------------------------
create table public.table_reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  restaurant_id uuid not null references public.restaurants (id) on delete restrict,
  date date not null,
  time time not null,
  people integer not null check (people >= 1),
  status text not null default 'pending' check (
    status in ('pending', 'confirmed', 'completed', 'no_show', 'declined', 'cancelled', 'expired')
  ),

  customer_name text not null check (char_length(customer_name) between 1 and 200),
  customer_email text not null check (char_length(customer_email) between 3 and 320),
  customer_whatsapp text not null check (char_length(customer_whatsapp) between 6 and 20),
  customer_locale text not null default 'en' check (customer_locale in ('en', 'es')),
  notes text check (notes is null or char_length(notes) <= 1000),
  source_ref text check (source_ref is null or source_ref ~ '^[a-z0-9_-]{1,64}$'),

  confirmed_at timestamptz,
  declined_at timestamptz,
  cancelled_at timestamptz,
  reminder_sent_at timestamptz,
  overdue_alert_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index table_reservations_slot_idx on public.table_reservations (restaurant_id, date, time)
  where status in ('pending', 'confirmed', 'completed');
create index table_reservations_status_idx on public.table_reservations (status, date);
create index table_reservations_created_idx on public.table_reservations (created_at desc);

create trigger table_reservations_set_updated_at before update on public.table_reservations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Historial de restaurantes y de sus reservas (equivalente a booking_events)
-- ---------------------------------------------------------------------
create table public.restaurant_events (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  reservation_id uuid references public.table_reservations (id) on delete cascade,
  type text not null check (char_length(type) between 1 and 80),
  payload jsonb not null default '{}'::jsonb,
  actor text not null default 'system', -- system | customer | restaurant | cron | admin:<email>
  created_at timestamptz not null default now()
);

create index restaurant_events_restaurant_idx on public.restaurant_events (restaurant_id, created_at);
create index restaurant_events_reservation_idx on public.restaurant_events (reservation_id, created_at);

-- ---------------------------------------------------------------------
-- Seguridad: el público solo lee las columnas públicas de restaurantes publicados.
-- ---------------------------------------------------------------------
alter table public.restaurants enable row level security;
alter table public.table_reservations enable row level security;
alter table public.restaurant_events enable row level security;

revoke all on public.restaurants, public.table_reservations, public.restaurant_events from anon, authenticated;
grant select (
  id, slug, status, name, cuisine, zone, address, map_url, description_en, description_es, instagram,
  cover_image_url, sort_order, hours, blackout_dates, slot_minutes, seats_per_slot, max_party,
  min_notice_hours, created_at, updated_at
) on public.restaurants to anon, authenticated;
grant all on public.restaurants, public.table_reservations, public.restaurant_events to service_role;

create policy "Público lee restaurantes publicados"
  on public.restaurants for select to anon, authenticated
  using (status = 'published');

-- ---------------------------------------------------------------------
-- Personas ya reservadas por horario
-- ---------------------------------------------------------------------
create or replace function public.get_reserved_covers(p_restaurant_id uuid, p_from date, p_to date)
returns table (date date, start_time time, people integer)
language sql
stable
set search_path = ''
as $$
  select r.date, r.time as start_time, sum(r.people)::integer as people
  from public.table_reservations r
  where r.restaurant_id = p_restaurant_id
    and r.date between p_from and p_to
    and r.status in ('pending', 'confirmed', 'completed')
  group by r.date, r.time;
$$;

-- ---------------------------------------------------------------------
-- create_table_reservation: verifica todo con la fila del restaurante bloqueada, así dos
-- pedidos simultáneos no pueden pasarse del cupo del horario.
-- ---------------------------------------------------------------------
create or replace function public.create_table_reservation(
  p_restaurant_id uuid,
  p_date date,
  p_time time,
  p_people integer,
  p_customer_name text,
  p_customer_email text,
  p_customer_whatsapp text,
  p_customer_locale text,
  p_notes text default null,
  p_source_ref text default null
)
returns public.table_reservations
language plpgsql
set search_path = ''
as $$
declare
  v_rest public.restaurants%rowtype;
  v_now_local timestamp := (now() at time zone 'America/Panama');
  v_taken integer;
  v_code text;
  v_row public.table_reservations%rowtype;
begin
  select * into v_rest from public.restaurants where id = p_restaurant_id for update;
  if not found or v_rest.status <> 'published' then
    raise exception 'BBL:RESTAURANT_NOT_AVAILABLE' using errcode = 'P0001';
  end if;
  if p_people is null or p_people < 1 or p_people > v_rest.max_party then
    raise exception 'BBL:INVALID_PEOPLE' using errcode = 'P0001';
  end if;
  if (p_date + p_time) < v_now_local + make_interval(hours => v_rest.min_notice_hours) then
    raise exception 'BBL:MIN_NOTICE' using errcode = 'P0001';
  end if;
  if p_date > v_now_local::date + 60 then
    raise exception 'BBL:TOO_FAR' using errcode = 'P0001';
  end if;
  if p_date = any (v_rest.blackout_dates) then
    raise exception 'BBL:NO_SCHEDULE' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
    from jsonb_array_elements(v_rest.hours) h
    where (h -> 'weekdays') @> to_jsonb(extract(dow from p_date)::integer)
      and p_time between (h ->> 'from')::time and (h ->> 'to')::time
      and mod(extract(epoch from (p_time - (h ->> 'from')::time))::integer, v_rest.slot_minutes * 60) = 0
  ) then
    raise exception 'BBL:NO_SCHEDULE' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.table_reservations r
    where r.restaurant_id = v_rest.id and r.date = p_date and r.time = p_time
      and r.customer_email = lower(p_customer_email) and r.status in ('pending', 'confirmed')
  ) then
    raise exception 'BBL:DUPLICATE' using errcode = 'P0001';
  end if;

  select coalesce(sum(r.people), 0) into v_taken
  from public.table_reservations r
  where r.restaurant_id = v_rest.id and r.date = p_date and r.time = p_time
    and r.status in ('pending', 'confirmed', 'completed');
  if v_taken + p_people > v_rest.seats_per_slot then
    raise exception 'BBL:NO_CAPACITY' using errcode = 'P0001';
  end if;

  -- MESA-7K3FQ: mismo alfabeto sin caracteres ambiguos que las reservas de tours.
  loop
    v_code := 'MESA-' || substr(replace(public.generate_booking_code(), 'BBL-', '')
      || replace(public.generate_booking_code(), 'BBL-', ''), 1, 5);
    exit when not exists (select 1 from public.table_reservations r where r.code = v_code);
  end loop;

  insert into public.table_reservations (
    code, restaurant_id, date, time, people, customer_name, customer_email, customer_whatsapp,
    customer_locale, notes, source_ref
  ) values (
    v_code, v_rest.id, p_date, p_time, p_people, p_customer_name, lower(p_customer_email), p_customer_whatsapp,
    case when p_customer_locale = 'es' then 'es' else 'en' end, nullif(p_notes, ''), nullif(p_source_ref, '')
  )
  returning * into v_row;

  insert into public.restaurant_events (restaurant_id, reservation_id, type, payload, actor)
  values (v_rest.id, v_row.id, 'created', jsonb_build_object('people', p_people, 'source_ref', v_row.source_ref), 'customer');

  return v_row;
end;
$$;

revoke execute on function public.get_reserved_covers(uuid, date, date) from public, anon, authenticated;
revoke execute on function public.create_table_reservation(uuid, date, time, integer, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.get_reserved_covers(uuid, date, date) to service_role;
grant execute on function public.create_table_reservation(uuid, date, time, integer, text, text, text, text, text, text) to service_role;
