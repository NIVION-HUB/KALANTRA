-- Kalantra Migration 001: Core Schema, Deep-Time India/Bharat Support,
-- Multi-Country Slots, Pointer-First Provenance, Perspectives & Story Synthesis

create extension if not exists postgis;
create extension if not exists vector;
create extension if not exists pg_trgm;

-- ============================================================
-- 1. GEOGRAPHIC & CHRONOLOGICAL SLOTS (India Day-1 -> Global)
-- ============================================================

create table countries (
  code          text primary key, -- ISO 3166-1 alpha-2 e.g. 'IN', 'GB', 'AF', 'CN'
  name          text not null,
  native_names  jsonb not null default '{}'::jsonb,
  enabled_in_ui boolean not null default false,
  default_lat   double precision not null,
  default_lng   double precision not null,
  default_zoom  double precision not null default 4,
  display_order int not null default 999
);

create table eras (
  id                  bigint generated always as identity primary key,
  slug                text unique not null,
  country_code        text references countries(code), -- NULL = global / cross-regional
  title               text not null,
  start_year          int not null check (start_year <> 0), -- negative = BCE, no year 0
  end_year            int not null check (end_year <> 0),
  default_granularity text not null check (default_granularity in ('month','year','decade','century','millennium','deep_time')),
  fade_window_years   int not null default 50,
  display_order       int not null default 1,
  published           boolean not null default false
);

-- ============================================================
-- 2. CORE HISTORICAL ENTITIES (Events, Persons, Realms, Media)
-- ============================================================

create table realms (
  id                   bigint generated always as identity primary key,
  slug                 text unique not null,
  name                 text not null,
  name_i18n            jsonb not null default '{}'::jsonb,
  color_hex            text not null check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  start_year           int not null check (start_year <> 0),
  end_year             int check (end_year is null or end_year <> 0),
  primary_country_code text references countries(code),
  published            boolean not null default false
);

create table events (
  id                    bigint generated always as identity primary key,
  slug                  text unique not null,
  era_id                bigint references eras(id),
  title                 text not null,
  title_i18n            jsonb not null default '{}'::jsonb,
  summary_factual       text not null, -- strictly neutral archival/archaeological/physical facts
  summary_i18n          jsonb not null default '{}'::jsonb,
  event_type            text not null check (event_type in (
                          'event','milestone','treaty','battle','cultural','scientific','archaeological_site'
                        )),
  start_year            int not null check (start_year <> 0), -- supports down to -2,000,000+ BCE
  start_month           int check (start_month between 1 and 12),
  start_day             int check (start_day between 1 and 31),
  end_year              int check (end_year is null or end_year <> 0),
  end_month             int check (end_month between 1 and 12),
  end_day               int check (end_day between 1 and 31),
  circa_min_year        int check (circa_min_year is null or circa_min_year <> 0),
  circa_max_year        int check (circa_max_year is null or circa_max_year <> 0),
  date_precision        text not null default 'day'
                        check (date_precision in ('day','month','year','decade','century','millennium','circa','geological_ka_ma')),
  dating_method         text not null default 'archival_record'
                        check (dating_method in (
                          'archival_record','epigraphic','numismatic','radiocarbon_c14',
                          'luminescence_osl','cosmogenic_esr','stratigraphy','textual_tradition','oral_tradition'
                        )),
  latitude              double precision not null check (latitude between -90 and 90),
  longitude             double precision not null check (longitude between -180 and 180),
  geom                  geometry(Point, 4326),
  historical_place_name text,
  location_name         text not null,
  coordinate_precision  text not null default 'exact_site'
                        check (coordinate_precision in ('exact_site','settlement','region_approximate')),
  primary_country_code  text not null references countries(code),
  macro_region          text check (macro_region in (
                          'north','south','east','west','central','northeast','himalayan','maritime_overseas','global'
                        )),
  realm_id              bigint references realms(id),
  sensitivity_tier      text not null default 'standard'
                        check (sensitivity_tier in ('standard','sensitive','highly_contested')),
  is_contested          boolean not null default false,
  published             boolean not null default false,
  published_version     int not null default 1,
  created_by            uuid references auth.users(id),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create or replace function sync_event_geom_and_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.geom := ST_SetSRID(ST_MakePoint(new.longitude, new.latitude), 4326);
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_events_sync_geom
before insert or update on events
for each row
execute function sync_event_geom_and_updated_at();

create table event_countries (
  event_id     bigint not null references events(id) on delete cascade,
  country_code text not null references countries(code),
  role         text not null check (role in ('primary','affected','connected_world')),
  primary key (event_id, country_code)
);

create table persons (
  id                   bigint generated always as identity primary key,
  slug                 text unique not null,
  name                 text not null,
  name_i18n            jsonb not null default '{}'::jsonb,
  birth_year           int check (birth_year is null or birth_year <> 0),
  death_year           int check (death_year is null or death_year <> 0),
  summary_factual      text not null,
  latitude             double precision,
  longitude            double precision,
  primary_country_code text not null references countries(code),
  published            boolean not null default false
);

create table event_persons (
  event_id   bigint not null references events(id) on delete cascade,
  person_id  bigint not null references persons(id) on delete cascade,
  role       text not null,
  primary key (event_id, person_id)
);

-- ============================================================
-- 3. SOURCES & POINTER-FIRST PROOF LEDGER
-- ============================================================

create table sources (
  id                  bigint generated always as identity primary key,
  citation_key        text unique not null,
  author_or_creator   text not null,
  title               text not null,
  publication_archive text,
  year_published      int,
  kind                text not null check (kind in (
                        'primary_archival','archaeological','epigraphic','numismatic',
                        'primary_chronicle','secondary_peer_reviewed',
                        'community_text','oral_tradition_record'
                      )),
  external_resolver   text not null default 'url'
                      check (external_resolver in ('doi','isbn','wikidata','iiif','archive_org','url','physical_archive')),
  isbn_or_doi         text,
  wikidata_qid        text,
  iiif_manifest_url   text,
  archive_call_number text,
  url                 text,
  wayback_url         text,
  link_status         text not null default 'ok' check (link_status in ('ok','archived','broken')),
  last_checked_at     timestamptz,
  proof_storage_path  text,
  proof_sha256        text,
  license_status      text not null default 'reference_only',
  verified_by         uuid references auth.users(id),
  verified_at         timestamptz,
  created_at          timestamptz not null default now()
);

create table event_sources (
  event_id      bigint not null references events(id) on delete cascade,
  source_id     bigint not null references sources(id),
  claim_scope   text not null check (claim_scope in ('date','location','fact_summary','casualties','general')),
  page_or_folio text not null,
  excerpt_quote text,
  stance        text not null default 'supports' check (stance in ('supports','contextualizes','disputes')),
  primary key (event_id, source_id, claim_scope)
);

create table person_sources (
  person_id     bigint not null references persons(id) on delete cascade,
  source_id     bigint not null references sources(id),
  page_or_folio text not null,
  primary key (person_id, source_id)
);

create table realm_snapshots (
  id               bigint generated always as identity primary key,
  realm_id         bigint not null references realms(id) on delete cascade,
  valid_from_year  int not null check (valid_from_year <> 0),
  valid_from_month int check (valid_from_month between 1 and 12),
  valid_to_year    int check (valid_to_year is null or valid_to_year <> 0),
  valid_to_month   int check (valid_to_month between 1 and 12),
  province_ids     text[] not null default '{}',
  geojson_url      text,
  pmtiles_url      text,
  pmtiles_layer_id text,
  source_id        bigint not null references sources(id),
  page_or_folio    text not null,
  published        boolean not null default false
);

create table media_items (
  id          bigint generated always as identity primary key,
  event_id    bigint not null references events(id) on delete cascade,
  kind        text not null check (kind in ('map','inscription','manuscript','photograph','artifact')),
  title       text not null,
  storage_url text not null,
  license     text not null,
  attribution text not null,
  source_id   bigint not null references sources(id),
  published   boolean not null default false
);

-- ============================================================
-- 4. MULTI-PERSPECTIVE ENGINE, CAUSAL LINKS & STORY SYNTHESIS
-- ============================================================

create table perspective_groups (
  id           bigint generated always as identity primary key,
  slug         text unique not null,
  name         text not null,
  description  text not null,
  country_code text references countries(code)
);

create table perspectives (
  id                      bigint generated always as identity primary key,
  event_id                bigint not null references events(id) on delete cascade,
  group_id                bigint references perspective_groups(id),
  perspective_category    text not null default 'historiographical'
                          check (perspective_category in (
                            'historiographical','archaeological_interpretation','community_tradition','textual_chronology'
                          )),
  held_by_label           text not null,
  stance_summary          text not null,
  account_text            text not null,
  proposed_start_year     int check (proposed_start_year is null or proposed_start_year <> 0),
  proposed_circa_min_year int check (proposed_circa_min_year is null or proposed_circa_min_year <> 0),
  proposed_circa_max_year int check (proposed_circa_max_year is null or proposed_circa_max_year <> 0),
  evidence_grade          text not null check (evidence_grade in (
                            'archival_consensus','scholarly_debated','community_tradition_or_belief'
                          )),
  display_order           int not null default 1,
  published               boolean not null default false
);

create table perspective_sources (
  perspective_id bigint not null references perspectives(id) on delete cascade,
  source_id      bigint not null references sources(id),
  page_or_folio  text not null,
  excerpt_quote  text,
  primary key (perspective_id, source_id)
);

create table links (
  id                  bigint generated always as identity primary key,
  cause_id            bigint not null references events(id) on delete cascade,
  effect_id           bigint not null references events(id) on delete cascade,
  explanation_factual text not null,
  strength            text not null check (strength in ('strong','moderate','disputed')),
  perspective_id      bigint references perspectives(id) on delete set null,
  published           boolean not null default false,
  created_by          uuid references auth.users(id),
  check (cause_id <> effect_id)
);

create table link_sources (
  link_id       bigint not null references links(id) on delete cascade,
  source_id     bigint not null references sources(id),
  stance        text not null check (stance in ('supports','challenges')),
  page_or_folio text not null,
  excerpt_quote text,
  primary key (link_id, source_id)
);

create table evidence_claims (
  id             bigint generated always as identity primary key,
  event_id       bigint not null references events(id) on delete cascade,
  perspective_id bigint references perspectives(id) on delete cascade,
  claim_text     text not null,
  claim_order    int not null default 1,
  source_id      bigint not null references sources(id),
  page_or_folio  text not null,
  excerpt_quote  text,
  embedding      vector(1536),
  published      boolean not null default false,
  created_at     timestamptz not null default now()
);

create table narrative_reconstructions (
  id                  bigint generated always as identity primary key,
  event_id            bigint not null references events(id) on delete cascade,
  perspective_id      bigint references perspectives(id) on delete cascade,
  narrative_markdown  text not null,
  citation_map        jsonb not null,
  ai_assisted         boolean not null default false,
  ai_disclosure_label text,
  verifier_score      double precision not null default 1.0 check (verifier_score between 0 and 1),
  status              text not null default 'draft' check (status in ('draft','verified','published')),
  reviewed_by         uuid[] not null default '{}',
  published_at        timestamptz
);

create index idx_events_geom on events using gist (geom);
create index idx_events_time on events (start_year, end_year, primary_country_code) where published = true;
create index idx_events_title_trgm on events using gin (title gin_trgm_ops);
create index idx_links_cause_effect on links (cause_id, effect_id) where published = true;
create index idx_claims_event on evidence_claims (event_id, perspective_id) where published = true;
create index idx_claims_embedding on evidence_claims using hnsw (embedding vector_cosine_ops);

-- ============================================================
-- 5. VERIFIED CONTRIBUTORS, PROOF SUBMISSIONS & AUDIT TRAIL
-- ============================================================

create table contributor_profiles (
  user_id             uuid primary key references auth.users(id) on delete cascade,
  display_name        text not null,
  trust_tier          text not null default 'reader'
                      check (trust_tier in ('reader','verified_contributor','domain_reviewer','senior_moderator','admin')),
  verification_status text not null default 'unverified'
                      check (verification_status in ('unverified','pending','verified','suspended')),
  affiliation_or_bio  text,
  expertise_countries text[] not null default '{"IN"}',
  charter_accepted_at timestamptz,
  approved_count      int not null default 0,
  rejected_count      int not null default 0,
  verified_at         timestamptz,
  verified_by         uuid references auth.users(id)
);

create table submissions (
  id                  bigint generated always as identity primary key,
  submitter_id        uuid not null references contributor_profiles(user_id),
  target_type         text not null check (target_type in ('event','link','perspective','person','realm_snapshot','correction')),
  target_id           bigint,
  sensitivity_tier    text not null default 'standard'
                      check (sensitivity_tier in ('standard','sensitive','highly_contested')),
  payload             jsonb not null,
  proof_attachments   jsonb not null default '[]'::jsonb,
  auto_check_report   jsonb not null default '{}'::jsonb,
  status              text not null default 'pending_review'
                      check (status in ('draft','pending_review','needs_proof','second_review_required','approved','rejected')),
  reviewer_1_id       uuid references contributor_profiles(user_id),
  reviewer_1_decision text check (reviewer_1_decision in ('approve','needs_proof','reject')),
  reviewer_1_note     text,
  reviewer_2_id       uuid references contributor_profiles(user_id),
  reviewer_2_decision text check (reviewer_2_decision in ('approve','needs_proof','reject')),
  reviewer_2_note     text,
  submitted_at        timestamptz not null default now(),
  decided_at          timestamptz
);

create table revision_history (
  id          bigint generated always as identity primary key,
  entity_type text not null,
  entity_id   bigint not null,
  version     int not null,
  snapshot    jsonb not null,
  approved_by uuid[] not null,
  created_at  timestamptz not null default now()
);

create table dispute_reports (
  id                   bigint generated always as identity primary key,
  reporter_id          uuid references auth.users(id),
  entity_type          text not null,
  entity_id            bigint not null,
  category             text not null check (category in (
                         'factual_error','missing_perspective','biased_tone',
                         'broken_source','boundary_issue','legal_takedown'
                       )),
  description          text not null,
  suggested_source_url text,
  status               text not null default 'open' check (status in ('open','in_review','resolved','dismissed')),
  sla_due_at           timestamptz not null default (now() + interval '7 days'),
  resolved_by          uuid references auth.users(id),
  resolution_note      text,
  created_at           timestamptz not null default now()
);
