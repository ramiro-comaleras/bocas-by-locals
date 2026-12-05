-- =====================================================================
-- Funciones de reserva, cupos, límite de intentos y liquidaciones.
-- Solo las ejecuta el servidor (service_role).
--
-- Errores: se lanzan con mensajes 'BBL:<CODIGO>' para que la app los traduzca.
-- =====================================================================

-- Código legible y único, ej. BBL-7K3F (sin caracteres ambiguos 0/O, 1/I/L).
create or replace function public.generate_booking_code()
returns text
language plpgsql
set search_path = ''
as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  candidate text;
  attempts integer := 0;
begin
  loop
    candidate := 'BBL-';
    for i in 1..4 loop
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::integer, 1);
    end loop;
    exit when not exists (select 1 from public.bookings b where b.code = candidate);
    attempts := attempts + 1;
    if attempts > 20 then
      -- Muy improbable: alargar el código.
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::integer, 1);
      exit when not exists (select 1 from public.bookings b where b.code = candidate);
    end if;
  end loop;
  return candidate;
end;
$$;

-- Personas que ocupan cupo en una salida:
-- pending_payment no vencidas + paid_pending_confirmation + confirmed + completed.
create or replace function public.get_booked_seats(p_experience_id uuid, p_from date, p_to date)
returns table (date date, start_time time, people integer)
language sql
stable
set search_path = ''
as $$
  select b.date, b.start_time, sum(b.people)::integer as people
  from public.bookings b
  where b.experience_id = p_experience_id
    and b.date between p_from and p_to
    and (
      b.status in ('paid_pending_confirmation', 'confirmed', 'completed')
      or (b.status = 'pending_payment' and b.expires_at > now())
    )
  group by b.date, b.start_time;
$$;

-- ---------------------------------------------------------------------
-- create_pending_booking
-- Dentro de una transacción y con bloqueo de la fila de la experiencia
-- (SELECT ... FOR UPDATE), verifica estado, horario, bloqueos, anticipación
-- mínima, rango de personas y cupo. Recién ahí calcula el precio y crea la
-- reserva pending_payment con vencimiento.
-- Dos reservas simultáneas de la misma experiencia se serializan: la segunda
-- espera a que la primera termine y vuelve a contar el cupo.
-- ---------------------------------------------------------------------
create or replace function public.create_pending_booking(
  p_experience_id uuid,
  p_date date,
  p_start_time time,
  p_people integer,
  p_customer_name text,
  p_customer_email text,
  p_customer_whatsapp text,
  p_customer_locale text,
  p_staying_at text default null,
  p_notes text default null,
  p_source_ref text default null,
  p_hold_minutes integer default 30
)
returns public.bookings
language plpgsql
set search_path = ''
as $$
declare
  v_exp public.experiences%rowtype;
  v_provider public.providers%rowtype;
  v_now_local timestamp := (now() at time zone 'America/Panama');
  v_departure timestamp;
  v_taken integer;
  v_unit integer;
  v_total integer;
  v_commission integer;
  v_booking public.bookings%rowtype;
begin
  if p_people is null or p_people < 1 then
    raise exception 'BBL:INVALID_PEOPLE' using errcode = 'P0001';
  end if;

  -- Bloqueo: serializa todas las reservas de esta experiencia.
  select * into v_exp from public.experiences where id = p_experience_id for update;
  if not found or v_exp.status <> 'published' then
    raise exception 'BBL:EXPERIENCE_NOT_AVAILABLE' using errcode = 'P0001';
  end if;

  select * into v_provider from public.providers where id = v_exp.provider_id;
  if not found or not v_provider.active then
    raise exception 'BBL:EXPERIENCE_NOT_AVAILABLE' using errcode = 'P0001';
  end if;

  if p_people < v_exp.min_people or p_people > v_exp.max_people then
    raise exception 'BBL:INVALID_PEOPLE' using errcode = 'P0001';
  end if;

  v_departure := p_date + p_start_time;
  if v_departure < v_now_local + make_interval(hours => v_exp.min_notice_hours) then
    raise exception 'BBL:MIN_NOTICE' using errcode = 'P0001';
  end if;
  if p_date > (v_now_local::date + 120) then
    raise exception 'BBL:TOO_FAR' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.experience_schedules s
    where s.experience_id = v_exp.id
      and extract(dow from p_date)::smallint = any (s.weekdays)
      and s.start_time = p_start_time
      and s.valid_from <= p_date
      and (s.valid_to is null or s.valid_to >= p_date)
  ) then
    raise exception 'BBL:NO_SCHEDULE' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.experience_blackouts bo
    where bo.experience_id = v_exp.id and bo.date = p_date
  ) then
    raise exception 'BBL:BLACKOUT' using errcode = 'P0001';
  end if;

  select coalesce(sum(b.people), 0) into v_taken
  from public.bookings b
  where b.experience_id = v_exp.id
    and b.date = p_date
    and b.start_time = p_start_time
    and (
      b.status in ('paid_pending_confirmation', 'confirmed', 'completed')
      or (b.status = 'pending_payment' and b.expires_at > now())
    );

  if v_taken + p_people > v_exp.capacity_per_departure then
    raise exception 'BBL:NO_CAPACITY' using errcode = 'P0001';
  end if;

  -- Precio calculado SIEMPRE acá, nunca desde el navegador.
  v_unit := v_exp.price_cents;
  if v_exp.pricing_mode = 'per_person' then
    v_total := v_exp.price_cents * p_people;
  else
    v_total := v_exp.price_cents;
  end if;
  v_commission := round(v_total * v_provider.commission_pct / 100.0)::integer;

  insert into public.bookings (
    code, experience_id, provider_id, date, start_time, people,
    unit_price_cents, total_cents, commission_pct, commission_cents, provider_amount_cents, currency,
    status, customer_name, customer_email, customer_whatsapp, customer_locale,
    staying_at, notes, source_ref, expires_at
  ) values (
    public.generate_booking_code(), v_exp.id, v_exp.provider_id, p_date, p_start_time, p_people,
    v_unit, v_total, v_provider.commission_pct, v_commission, v_total - v_commission, 'usd',
    'pending_payment', p_customer_name, lower(p_customer_email), p_customer_whatsapp,
    case when p_customer_locale = 'es' then 'es' else 'en' end,
    nullif(p_staying_at, ''), nullif(p_notes, ''), nullif(p_source_ref, ''),
    now() + make_interval(mins => greatest(p_hold_minutes, 1))
  )
  returning * into v_booking;

  insert into public.booking_events (booking_id, type, payload, actor)
  values (
    v_booking.id,
    'created',
    jsonb_build_object(
      'status', 'pending_payment',
      'total_cents', v_total,
      'people', p_people,
      'source_ref', v_booking.source_ref
    ),
    'customer'
  );

  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------
-- Límite básico de intentos: ventana fija por clave (ej. "book:<ip>").
-- Devuelve true si el intento está permitido.
-- ---------------------------------------------------------------------
create or replace function public.hit_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_count integer;
begin
  insert into public.rate_limits (key, window_start, count)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set count = public.rate_limits.count + 1
  returning count into v_count;

  -- Limpieza ocasional de ventanas viejas.
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_count <= p_max;
end;
$$;

-- ---------------------------------------------------------------------
-- Liquidación: crea el pago al proveedor y vincula las reservas, todo junto.
-- ---------------------------------------------------------------------
create or replace function public.mark_payout_paid(
  p_provider_id uuid,
  p_period_start date,
  p_period_end date,
  p_booking_ids uuid[],
  p_reference text default null,
  p_notes text default null,
  p_actor text default 'admin'
)
returns public.payouts
language plpgsql
set search_path = ''
as $$
declare
  v_amount integer;
  v_count integer;
  v_payout public.payouts%rowtype;
begin
  if p_booking_ids is null or cardinality(p_booking_ids) = 0 then
    raise exception 'BBL:NOTHING_TO_PAY' using errcode = 'P0001';
  end if;

  perform 1 from public.bookings where id = any (p_booking_ids) for update;

  select coalesce(sum(b.provider_amount_cents), 0)::integer, count(*)::integer
  into v_amount, v_count
  from public.bookings b
  where b.id = any (p_booking_ids)
    and b.provider_id = p_provider_id
    and b.payout_id is null
    and b.status in ('confirmed', 'completed');

  if v_count = 0 then
    raise exception 'BBL:NOTHING_TO_PAY' using errcode = 'P0001';
  end if;
  if v_count <> cardinality(p_booking_ids) then
    raise exception 'BBL:BOOKINGS_CHANGED' using errcode = 'P0001';
  end if;

  insert into public.payouts (provider_id, period_start, period_end, amount_cents, status, paid_at, reference, notes)
  values (p_provider_id, p_period_start, p_period_end, v_amount, 'paid', now(), nullif(p_reference, ''), nullif(p_notes, ''))
  returning * into v_payout;

  update public.bookings set payout_id = v_payout.id where id = any (p_booking_ids);

  insert into public.booking_events (booking_id, type, payload, actor)
  select id, 'payout_marked_paid', jsonb_build_object('payout_id', v_payout.id, 'reference', p_reference), p_actor
  from public.bookings where id = any (p_booking_ids);

  return v_payout;
end;
$$;

-- Solo el servidor ejecuta estas funciones.
revoke execute on function public.generate_booking_code() from public, anon, authenticated;
revoke execute on function public.get_booked_seats(uuid, date, date) from public, anon, authenticated;
revoke execute on function public.create_pending_booking(uuid, date, time, integer, text, text, text, text, text, text, text, integer) from public, anon, authenticated;
revoke execute on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.mark_payout_paid(uuid, date, date, uuid[], text, text, text) from public, anon, authenticated;

grant execute on function public.generate_booking_code() to service_role;
grant execute on function public.get_booked_seats(uuid, date, date) to service_role;
grant execute on function public.create_pending_booking(uuid, date, time, integer, text, text, text, text, text, text, text, integer) to service_role;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
grant execute on function public.mark_payout_paid(uuid, date, date, uuid[], text, text, text) to service_role;
