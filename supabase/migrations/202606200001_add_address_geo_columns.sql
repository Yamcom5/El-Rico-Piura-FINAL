-- Adds map-derived metadata to addresses. All nullable: existing manual addresses
-- (street/number/district/city/phone) keep working untouched, this is additive only.
alter table public.addresses
  add column if not exists formatted_address text,
  add column if not exists google_place_id text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists location_source text,
  add column if not exists reference_note text;
