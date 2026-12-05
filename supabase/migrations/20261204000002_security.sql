-- =====================================================================
-- Seguridad: Row Level Security, permisos y Storage
--
-- Regla: el público (anon) solo LEE experiencias publicadas, categorías,
-- horarios, bloqueos y site_settings. Todo lo demás (reservas, proveedores,
-- liquidaciones...) pasa por el servidor con la service role key.
-- =====================================================================

alter table public.providers enable row level security;
alter table public.categories enable row level security;
alter table public.experiences enable row level security;
alter table public.experience_schedules enable row level security;
alter table public.experience_blackouts enable row level security;
alter table public.payouts enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;
alter table public.site_settings enable row level security;
alter table public.stripe_events enable row level security;
alter table public.used_provider_tokens enable row level security;
alter table public.rate_limits enable row level security;

-- Permisos de tabla explícitos (defensa en profundidad además de RLS)
revoke all on all tables in schema public from anon, authenticated;
grant select on
  public.categories,
  public.experiences,
  public.experience_schedules,
  public.experience_blackouts,
  public.site_settings
to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Lectura pública
create policy "Público lee categorías"
  on public.categories for select to anon, authenticated
  using (true);

create policy "Público lee experiencias publicadas"
  on public.experiences for select to anon, authenticated
  using (status = 'published');

create policy "Público lee horarios de experiencias publicadas"
  on public.experience_schedules for select to anon, authenticated
  using (
    exists (
      select 1 from public.experiences e
      where e.id = experience_schedules.experience_id and e.status = 'published'
    )
  );

create policy "Público lee bloqueos de experiencias publicadas"
  on public.experience_blackouts for select to anon, authenticated
  using (
    exists (
      select 1 from public.experiences e
      where e.id = experience_blackouts.experience_id and e.status = 'published'
    )
  );

create policy "Público lee el contenido del sitio"
  on public.site_settings for select to anon, authenticated
  using (true);

-- providers, payouts, bookings, booking_events, stripe_events, used_provider_tokens
-- y rate_limits NO tienen políticas: anon y authenticated no pueden leer ni escribir.

-- ---------------------------------------------------------------------
-- Storage: bucket "media" público para lectura.
-- La escritura se hace desde el panel con URLs firmadas que genera el servidor
-- (service role) después de verificar que el usuario es admin.
-- No se crean políticas de escritura para anon/authenticated.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  52428800, -- 50 MB (límite del plan gratis de Supabase)
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif',
    'video/mp4', 'video/webm', 'video/quicktime'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
