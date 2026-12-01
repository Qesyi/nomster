-- Restaurant data now comes from OpenStreetMap via Geoapify (no ratings, no photos). Keep the old rating / price_level /
-- photo_name columns (they are simply null) and add the cuisine label OSM does provide.
alter table public.restaurants add column if not exists cuisine text;
