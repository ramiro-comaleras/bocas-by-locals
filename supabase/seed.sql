-- =====================================================================
-- Semilla de ejemplo. Todo lleva el prefijo [EJEMPLO] para que la web no esté
-- vacía y se pueda probar el flujo completo. Nada de esto es real: precios,
-- proveedor y textos son de prueba. Borralo o archivalo antes de salir en vivo.
-- Es idempotente: se puede correr varias veces.
-- =====================================================================

-- Categorías (estas sí son las definitivas)
insert into public.categories (id, slug, name_en, name_es, sort_order) values
  ('c0000000-0000-4000-8000-000000000001', 'island-hopping-boat-tours', 'Island hopping & boat tours', 'Islas y paseos en bote', 1),
  ('c0000000-0000-4000-8000-000000000002', 'snorkel-diving', 'Snorkel & diving', 'Snorkel y buceo', 2),
  ('c0000000-0000-4000-8000-000000000003', 'surf', 'Surf', 'Surf', 3),
  ('c0000000-0000-4000-8000-000000000004', 'nature-wildlife', 'Nature & wildlife', 'Naturaleza y vida silvestre', 4),
  ('c0000000-0000-4000-8000-000000000005', 'bioluminescence', 'Bioluminescence', 'Bioluminiscencia', 5),
  ('c0000000-0000-4000-8000-000000000006', 'food-cacao', 'Food & cacao', 'Comida y cacao', 6),
  ('c0000000-0000-4000-8000-000000000007', 'wellness', 'Wellness', 'Bienestar', 7),
  ('c0000000-0000-4000-8000-000000000008', 'nightlife', 'Nightlife', 'Vida nocturna', 8)
on conflict (id) do nothing;

-- Proveedor de ejemplo (email reservado example.com: no llega a nadie)
insert into public.providers (id, name, contact_name, whatsapp, email, commission_pct, payout_notes, active) values
  ('a0000000-0000-4000-8000-000000000001', '[EJEMPLO] Proveedor de prueba', '[EJEMPLO] Contacto', null,
   'proveedor-ejemplo@example.com', 18, '[EJEMPLO] Datos de pago privados: banco, Yappy, etc.', true)
on conflict (id) do nothing;

-- Experiencias de ejemplo
insert into public.experiences (
  id, slug, type, provider_id, category_id, status,
  title_en, title_es, summary_en, summary_es, description_en, description_es,
  includes_en, includes_es, not_included_en, not_included_es, what_to_bring_en, what_to_bring_es,
  duration_minutes, languages, meeting_point_en, meeting_point_es, meeting_point_map_url,
  pricing_mode, price_cents, min_people, max_people, capacity_per_departure, min_notice_hours,
  cancellation_policy_en, cancellation_policy_es, cover_image_url, gallery, featured, sort_order
) values
(
  'e0000000-0000-4000-8000-000000000001', 'ejemplo-island-hopping', 'tour',
  'a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'published',
  '[EJEMPLO] Island hopping tour', '[EJEMPLO] Tour por las islas',
  '[EJEMPLO] Sample experience to test the site. Replace it with a real tour from the admin panel.',
  '[EJEMPLO] Experiencia de prueba para probar el sitio. Reemplazala por un tour real desde el panel.',
  E'[EJEMPLO] This is sample text.\n\n[COMPLETAR] Describe the tour here: route, stops, what makes it special and who it is for.',
  E'[EJEMPLO] Este es un texto de ejemplo.\n\n[COMPLETAR] Describí acá el tour: recorrido, paradas, qué lo hace especial y para quién es.',
  array['[EJEMPLO] Included item 1', '[EJEMPLO] Included item 2'], array['[EJEMPLO] Incluido 1', '[EJEMPLO] Incluido 2'],
  array['[EJEMPLO] Not included item'], array['[EJEMPLO] No incluido'],
  array['[EJEMPLO] Item to bring'], array['[EJEMPLO] Algo para llevar'],
  360, array['en', 'es'],
  '[COMPLETAR] Meeting point', '[COMPLETAR] Punto de encuentro', null,
  'per_person', 1000, 1, 8, 10, 14,
  '[DEFINIR] Cancellation policy for this experience.', '[DEFINIR] Política de cancelación de esta experiencia.',
  '/placeholders/experience-1.svg',
  '[{"url":"/placeholders/experience-1.svg","alt_en":"Sample illustration: boat between islands","alt_es":"Ilustración de ejemplo: bote entre islas","order":0},{"url":"/placeholders/experience-2.svg","alt_en":"Sample illustration: beach with palm trees","alt_es":"Ilustración de ejemplo: playa con palmeras","order":1},{"url":"/placeholders/experience-3.svg","alt_en":"Sample illustration: sunset over the sea","alt_es":"Ilustración de ejemplo: atardecer sobre el mar","order":2}]'::jsonb,
  true, 1
),
(
  'e0000000-0000-4000-8000-000000000002', 'ejemplo-bioluminescence', 'tour',
  'a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000005', 'published',
  '[EJEMPLO] Bioluminescence night tour', '[EJEMPLO] Tour nocturno de bioluminiscencia',
  '[EJEMPLO] Sample night experience to test schedules and capacity.',
  '[EJEMPLO] Experiencia nocturna de prueba para probar horarios y cupos.',
  E'[EJEMPLO] This is sample text.\n\n[COMPLETAR] Describe the experience here.',
  E'[EJEMPLO] Este es un texto de ejemplo.\n\n[COMPLETAR] Describí acá la experiencia.',
  array['[EJEMPLO] Included item'], array['[EJEMPLO] Incluido'],
  array['[EJEMPLO] Not included item'], array['[EJEMPLO] No incluido'],
  array['[EJEMPLO] Item to bring'], array['[EJEMPLO] Algo para llevar'],
  120, array['en', 'es'],
  '[COMPLETAR] Meeting point', '[COMPLETAR] Punto de encuentro', null,
  'per_person', 1500, 2, 6, 8, 14,
  '[DEFINIR] Cancellation policy for this experience.', '[DEFINIR] Política de cancelación de esta experiencia.',
  '/placeholders/experience-3.svg',
  '[{"url":"/placeholders/experience-3.svg","alt_en":"Sample illustration: sea at dusk","alt_es":"Ilustración de ejemplo: mar al anochecer","order":0},{"url":"/placeholders/experience-1.svg","alt_en":"Sample illustration: boat between islands","alt_es":"Ilustración de ejemplo: bote entre islas","order":1}]'::jsonb,
  true, 2
),
(
  'e0000000-0000-4000-8000-000000000003', 'ejemplo-cacao-privado', 'experience',
  'a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000006', 'published',
  '[EJEMPLO] Private cacao experience', '[EJEMPLO] Experiencia privada de cacao',
  '[EJEMPLO] Sample per-group experience to test group pricing.',
  '[EJEMPLO] Experiencia de prueba con precio por grupo.',
  E'[EJEMPLO] This is sample text.\n\n[COMPLETAR] Describe the experience here.',
  E'[EJEMPLO] Este es un texto de ejemplo.\n\n[COMPLETAR] Describí acá la experiencia.',
  array['[EJEMPLO] Included item'], array['[EJEMPLO] Incluido'],
  array[]::text[], array[]::text[],
  array['[EJEMPLO] Item to bring'], array['[EJEMPLO] Algo para llevar'],
  180, array['es'],
  '[COMPLETAR] Meeting point', '[COMPLETAR] Punto de encuentro', null,
  'per_group', 2500, 1, 6, 6, 24,
  '[DEFINIR] Cancellation policy for this experience.', '[DEFINIR] Política de cancelación de esta experiencia.',
  '/placeholders/experience-2.svg',
  '[{"url":"/placeholders/experience-2.svg","alt_en":"Sample illustration: beach with palm trees","alt_es":"Ilustración de ejemplo: playa con palmeras","order":0}]'::jsonb,
  true, 3
)
on conflict (id) do nothing;

-- Horarios (0 = domingo ... 6 = sábado)
insert into public.experience_schedules (id, experience_id, weekdays, start_time, valid_from) values
  ('50000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', array[0,1,2,3,4,5,6]::smallint[], '09:00', '2026-01-01'),
  ('50000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000002', array[1,2,3,4,5,6]::smallint[], '19:00', '2026-01-01'),
  ('50000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000003', array[2,4,6]::smallint[], '10:00', '2026-01-01'),
  ('50000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000003', array[2,4,6]::smallint[], '14:00', '2026-01-01')
on conflict (id) do nothing;

-- Contenido del home: destacadas de ejemplo (el resto usa los textos por defecto del código)
update public.site_settings
set data = jsonb_set(
  data,
  '{featured_experience_ids}',
  '["e0000000-0000-4000-8000-000000000001","e0000000-0000-4000-8000-000000000002","e0000000-0000-4000-8000-000000000003"]'::jsonb
)
where id = 1 and not (data ? 'featured_experience_ids');

-- Restaurantes de ejemplo (emails example.com: no llegan a nadie)
insert into public.restaurants (
  id, slug, status, name, cuisine, zone, address, description_en, description_es, cover_image_url, sort_order,
  hours, seats_per_slot, max_party, min_notice_hours, contact_name, whatsapp, email, published_at
) values
(
  'b0000000-0000-4000-8000-000000000001', 'ejemplo-restaurante-1', 'published', '[EJEMPLO] Restaurante uno',
  '[EJEMPLO] Cocina', '[EJEMPLO] Zona', '[COMPLETAR] Dirección',
  '[EJEMPLO] Sample text. The restaurant describes its food and its place here.',
  '[EJEMPLO] Texto de prueba. Acá el restaurante cuenta qué cocina y cómo es el lugar.',
  '/placeholders/restaurant-1.svg', 1, '[{"weekdays":[0,1,2,3,4,5,6],"from":"18:00","to":"21:30"}]', 12, 8, 3,
  '[EJEMPLO] Contacto', '+50760000001', 'restaurante-1@example.com', now()
),
(
  'b0000000-0000-4000-8000-000000000002', 'ejemplo-restaurante-2', 'published', '[EJEMPLO] Restaurante dos',
  '[EJEMPLO] Cocina', '[EJEMPLO] Zona', '[COMPLETAR] Dirección',
  '[EJEMPLO] Sample text. The restaurant describes its food and its place here.',
  '[EJEMPLO] Texto de prueba. Acá el restaurante cuenta qué cocina y cómo es el lugar.',
  '/placeholders/restaurant-2.svg', 2,
  '[{"weekdays":[1,2,3,4,5,6],"from":"12:00","to":"14:30"},{"weekdays":[4,5,6],"from":"18:30","to":"21:00"}]', 10, 6, 3,
  '[EJEMPLO] Contacto', '+50760000002', 'restaurante-2@example.com', now()
),
(
  'b0000000-0000-4000-8000-000000000003', 'ejemplo-restaurante-3', 'published', '[EJEMPLO] Restaurante tres',
  '[EJEMPLO] Cocina', '[EJEMPLO] Zona', '[COMPLETAR] Dirección',
  '[EJEMPLO] Sample text. The restaurant describes its food and its place here.',
  '[EJEMPLO] Texto de prueba. Acá el restaurante cuenta qué cocina y cómo es el lugar.',
  '/placeholders/restaurant-3.svg', 3, '[{"weekdays":[0,2,3,4,5,6],"from":"08:00","to":"11:00"}]', 8, 6, 3,
  '[EJEMPLO] Contacto', '+50760000003', 'restaurante-3@example.com', now()
)
on conflict (id) do nothing;
