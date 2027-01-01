-- Kalantra Migration 003: Live-Scraped SST Geography & Mineral Resources (2026+)
-- Stores normalized, regularly refreshed resources scraped from authoritative sources
-- (Wikidata SPARQL, OpenStreetMap Overpass, USGS MRDS, GSI/OGD feeds) with mandatory source URLs.

create table if not exists sst_resources (
  id                text primary key,
  name              text not null,
  category          text not null check (category in (
                      'coal','gold','silver_zinc','iron_ore','copper_bauxite',
                      'diamond_gems','uranium_atomic','oil_gas','hydro_dam',
                      'solar_renewable','steel_industry','ports_transport','heritage_sites'
                    )),
  commodities       text[] not null default '{}',
  latitude          double precision not null check (latitude between -90 and 90),
  longitude         double precision not null check (longitude between -180 and 180),
  geom              geometry(Point, 4326),
  state_or_region   text,
  country_code      text not null references countries(code),
  operator_name     text,
  output_capacity   text,
  description       text,
  data_year         int not null default 2026,
  last_modified_at  timestamptz,
  fetched_at        timestamptz not null default now()
);

create table if not exists sst_resource_sources (
  resource_id       text not null references sst_resources(id) on delete cascade,
  provider          text not null check (provider in ('wikidata','openstreetmap','usgs','wikipedia','official_ref')),
  label             text not null,
  url               text not null,
  record_id         text not null,
  last_modified_at  timestamptz,
  retrieved_at      timestamptz not null default now(),
  primary key (resource_id, url)
);

create or replace function sync_sst_resource_geom()
returns trigger
language plpgsql
as $$
begin
  new.geom := ST_SetSRID(ST_MakePoint(new.longitude, new.latitude), 4326);
  return new;
end;
$$;

create trigger trg_sst_resources_sync_geom
before insert or update on sst_resources
for each row execute function sync_sst_resource_geom();

create index if not exists idx_sst_resources_geom on sst_resources using gist (geom);
create index if not exists idx_sst_resources_cat_year on sst_resources (category, data_year, country_code);
create index if not exists idx_sst_resources_name_trgm on sst_resources using gin (name gin_trgm_ops);

alter table sst_resources enable row level security;
alter table sst_resource_sources enable row level security;

create policy "Public read sst_resources" on sst_resources for select using (true);
create policy "Public read sst_resource_sources" on sst_resource_sources for select using (true);
