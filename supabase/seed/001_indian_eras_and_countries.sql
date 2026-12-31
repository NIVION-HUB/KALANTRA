-- Kalantra Seed 001: Country Slots (India Enabled + Global Slots) & 8 Indian Macro-Eras

insert into countries (code, name, native_names, enabled_in_ui, default_lat, default_lng, default_zoom, display_order)
values
  ('IN', 'India / Ancient Bharat', '{"hi":"भारत","sa":"भारतवर्षम्","ta":"இந்தியா"}'::jsonb, true, 22.5, 79.0, 3.6, 1),
  ('GB', 'United Kingdom', '{}'::jsonb, false, 52.5, -1.5, 4.5, 2),
  ('AF', 'Afghanistan', '{}'::jsonb, false, 33.9, 67.7, 4.5, 3),
  ('IR', 'Iran / Persia', '{}'::jsonb, false, 32.4, 53.7, 4.2, 4),
  ('LK', 'Sri Lanka', '{}'::jsonb, false, 7.8, 80.7, 5.5, 5),
  ('ID', 'Indonesia', '{}'::jsonb, false, -2.5, 118.0, 4.0, 6),
  ('CN', 'China', '{}'::jsonb, false, 35.8, 104.1, 3.8, 7),
  ('GR', 'Greece', '{}'::jsonb, false, 39.0, 22.0, 5.0, 8)
on conflict (code) do nothing;

insert into eras (slug, country_code, title, start_year, end_year, default_granularity, fade_window_years, display_order, published)
values
  ('deep-prehistory', 'IN', 'Deep Prehistory: Paleolithic & Mesolithic', -2000000, -7000, 'deep_time', 500000, 1, true),
  ('neolithic-indus-sarasvati', 'IN', 'Neolithic & Indus–Sarasvati (Harappan)', -9000, -1300, 'century', 1000, 2, true),
  ('vedic-mahajanapadas', 'IN', 'Vedic, Epics, Iron Age & Mahajanapadas', -1500, -322, 'century', 300, 3, true),
  ('classical-sangam', 'IN', 'Classical Empires & Sangam Age', -322, 550, 'year', 200, 4, true),
  ('early-medieval', 'IN', 'Early Medieval & Regional Kingdoms', 550, 1200, 'year', 200, 5, true),
  ('late-medieval-early-modern', 'IN', 'Late Medieval, Bhakti & Early Modern', 1200, 1757, 'year', 150, 6, true),
  ('colonial-freedom-struggle', 'IN', 'Colonial Era & Freedom Struggle (incl. 1857–1858)', 1757, 1947, 'year', 30, 7, true),
  ('republic-of-india', 'IN', 'Republic of India', 1947, 2026, 'year', 25, 8, true)
on conflict (slug) do nothing;
