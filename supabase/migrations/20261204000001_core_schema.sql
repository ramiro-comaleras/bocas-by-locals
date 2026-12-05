-- =====================================================================
-- Bocas by Locals · Esquema principal (Fase 0)
-- Montos en centavos (enteros). Moneda USD. Zona horaria del negocio: America/Panama.
-- Los "enums" son text + check para poder sumar valores en fases futuras
-- (por ejemplo experiences.type = 'restaurant' en la Fase 1).
-- =====================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Proveedores (operadores, guías, experiencias locales)
-- ---------------------------------------------------------------------
create table public.providers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  contact_name text check (contact_name is null or char_length(contact_name) <= 200),
  -- Formato E.164: +5076XXXXXXX
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+[1-9][0-9]{6,14}$'),
  email text check (email is null or char_length(email) <= 320),
  commission_pct numeric(5, 2) not null default 18 check (commission_pct >= 0 and commission_pct <= 100),
  payout_notes text, -- privado: banco, Yappy, etc.
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger providers_set_updated_at before update on public.providers
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Categorías
-- ---------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_en text not null check (char_length(name_en) between 1 and 120),
  name_es text not null check (char_length(name_es) between 1 and 120),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Experiencias
-- ---------------------------------------------------------------------
create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  -- Fase 1: sumar 'restaurant' a este check.
  type text not null default 'tour' check (type in ('tour', 'experience')),
  provider_id uuid not null references public.providers (id) on delete restrict,
  category_id uuid references public.categories (id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),

  title_en text not null check (char_length(title_en) between 1 and 160),
  title_es text not null check (char_length(title_es) between 1 and 160),
  summary_en text not null default '' check (char_length(summary_en) <= 160),
  summary_es text not null default '' check (char_length(summary_es) <= 160),
  description_en text not null default '', -- markdown
  description_es text not null default '', -- markdown
  includes_en text[] not null default '{}',
  includes_es text[] not null default '{}',
  not_included_en text[] not null default '{}',
  not_included_es text[] not null default '{}',
  what_to_bring_en text[] not null default '{}',
  what_to_bring_es text[] not null default '{}',

  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 10080),
  languages text[] not null default '{}', -- idiomas del guía, códigos ISO: en, es, fr...
  meeting_point_en text not null default '',
  meeting_point_es text not null default '',
  meeting_point_map_url text check (meeting_point_map_url is null or meeting_point_map_url ~ '^https?://'),

  pricing_mode text not null default 'per_person' check (pricing_mode in ('per_person', 'per_group')),
  price_cents integer not null check (price_cents >= 0),
  min_people integer not null default 1 check (min_people >= 1),
  max_people integer not null check (max_people >= 1),
  capacity_per_departure integer not null check (capacity_per_departure >= 1),
  min_notice_hours integer not null default 14 check (min_notice_hours >= 0 and min_notice_hours <= 2160),

  cancellation_policy_en text not null default '',
  cancellation_policy_es text not null default '',

  cover_image_url text,
  -- [{ "url": "...", "alt_en": "...", "alt_es": "...", "order": 0 }]
  gallery jsonb not null default '[]'::jsonb check (jsonb_typeof(gallery) = 'array'),
  video_url text,
  featured boolean not null default false,
  sort_order integer not null default 0,

  seo_title_en text,
  seo_title_es text,
  seo_description_en text,
  seo_description_es text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint experiences_people_range check (max_people >= min_people)
);

create index experiences_status_idx on public.experiences (status, sort_order);
create index experiences_provider_idx on public.experiences (provider_id);
create index experiences_category_idx on public.experiences (category_id);

create trigger experiences_set_updated_at before update on public.experiences
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Horarios: días de la semana (0 = domingo ... 6 = sábado) + hora de salida
-- ---------------------------------------------------------------------
create table public.experience_schedules (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.experiences (id) on delete cascade,
  weekdays smallint[] not null check (
    cardinality(weekdays) > 0 and weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
  ),
  start_time time not null,
  valid_from date not null default current_date,
  valid_to date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint experience_schedules_valid_range check (valid_to is null or valid_to >= valid_from)
);

create index experience_schedules_experience_idx on public.experience_schedules (experience_id);

create trigger experience_schedules_set_updated_at before update on public.experience_schedules
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Fechas bloqueadas
-- ---------------------------------------------------------------------
create table public.experience_blackouts (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.experiences (id) on delete cascade,
  date date not null,
  reason text check (reason is null or char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  unique (experience_id, date)
);

-- ---------------------------------------------------------------------
-- Liquidaciones a proveedores (pago manual en Fase 0)
-- ---------------------------------------------------------------------
create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete restrict,
  period_start date not null,
  period_end date not null,
  amount_cents integer not null check (amount_cents >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid')),
  paid_at timestamptz,
  reference text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payouts_period check (period_end >= period_start)
);

create index payouts_provider_idx on public.payouts (provider_id, created_at desc);

create trigger payouts_set_updated_at before update on public.payouts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Reservas
-- pending_payment → paid_pending_confirmation → confirmed → completed
-- Salidas: declined, refunded, cancelled, expired
-- ---------------------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  experience_id uuid not null references public.experiences (id) on delete restrict,
  provider_id uuid not null references public.providers (id) on delete restrict, -- copia al reservar
  date date not null,
  start_time time not null,
  people integer not null check (people >= 1),

  -- Copiados al momento de reservar
  unit_price_cents integer not null check (unit_price_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  commission_pct numeric(5, 2) not null,
  commission_cents integer not null check (commission_cents >= 0),
  provider_amount_cents integer not null check (provider_amount_cents >= 0),
  currency text not null default 'usd',

  status text not null default 'pending_payment' check (
    status in (
      'pending_payment', 'paid_pending_confirmation', 'confirmed', 'completed',
      'declined', 'refunded', 'cancelled', 'expired'
    )
  ),

  customer_name text not null check (char_length(customer_name) between 1 and 200),
  customer_email text not null check (char_length(customer_email) between 3 and 320),
  customer_whatsapp text not null check (char_length(customer_whatsapp) between 6 and 20),
  customer_locale text not null default 'en' check (customer_locale in ('en', 'es')),
  staying_at text check (staying_at is null or char_length(staying_at) <= 200),
  notes text check (notes is null or char_length(notes) <= 2000),
  internal_notes text,
  source_ref text check (source_ref is null or source_ref ~ '^[a-z0-9_-]{1,64}$'),

  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  expires_at timestamptz,

  paid_at timestamptz,
  provider_notified_at timestamptz,
  confirmed_at timestamptz,
  declined_at timestamptz,
  cancelled_at timestamptz,
  refunded_at timestamptz,
  reminder_sent_at timestamptz,
  overdue_alert_sent_at timestamptz,
  payout_id uuid references public.payouts (id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint bookings_amounts check (commission_cents + provider_amount_cents = total_cents)
);

create index bookings_departure_idx on public.bookings (experience_id, date, start_time)
  where status in ('pending_payment', 'paid_pending_confirmation', 'confirmed', 'completed');
create index bookings_status_idx on public.bookings (status, date);
create index bookings_date_idx on public.bookings (date);
create index bookings_provider_idx on public.bookings (provider_id, status);
create index bookings_payment_intent_idx on public.bookings (stripe_payment_intent_id);
create index bookings_email_idx on public.bookings (lower(customer_email));
create index bookings_created_idx on public.bookings (created_at desc);
create index bookings_experience_idx on public.bookings (experience_id);
create index bookings_payout_idx on public.bookings (payout_id);

create trigger bookings_set_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Historial de cada reserva
-- ---------------------------------------------------------------------
create table public.booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  type text not null check (char_length(type) between 1 and 80),
  payload jsonb not null default '{}'::jsonb,
  actor text not null default 'system', -- system | customer | provider | stripe | cron | admin:<email>
  created_at timestamptz not null default now()
);

create index booking_events_booking_idx on public.booking_events (booking_id, created_at);

-- ---------------------------------------------------------------------
-- Contenido editable del sitio: una sola fila
-- ---------------------------------------------------------------------
create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);

create trigger site_settings_set_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

insert into public.site_settings (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Soporte técnico
-- ---------------------------------------------------------------------
-- Idempotencia del webhook de Stripe: un mismo evento nunca se procesa dos veces.
create table public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text
);

-- Links firmados del proveedor: cada token se usa una sola vez.
create table public.used_provider_tokens (
  jti text primary key,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  action text not null,
  used_at timestamptz not null default now()
);

create index used_provider_tokens_booking_idx on public.used_provider_tokens (booking_id);

-- Límite básico de intentos (por IP) en los endpoints de reserva.
create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);
