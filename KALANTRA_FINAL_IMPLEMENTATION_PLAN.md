# Kalantra — Final Implementation Plan

**Product Name:** Kalantra  
**Scope:** **All Known Indian & Ancient Bharat History Since Earliest Recorded Evidence** (from Lower Paleolithic ~2.0–1.5 Ma BCE through Mesolithic, Neolithic, Indus–Sarasvati, Vedic, Classical, Medieval, Colonial including 1857–1858, to Modern India) + built-in global slots for almost all countries  
**Core Mandate:** Zero political bias · Evidence under every event and connection · Verified contributor uploads with mandatory proof · Multi-community perspectives with reader-chosen lenses  
**Reference Assets in Workspace:**
- Draft baseline: [Kalantra tech stack, system design and build plan.md](file:///d:/D%20videos/project%20smart%20study/vibecoding/KALANTRA/Kalantra%20tech%20stack,%20system%20design%20and%20build%20plan.md)
- Public Globe Atlas UI reference: [image.jpg](file:///d:/D%20videos/project%20smart%20study/vibecoding/KALANTRA/image.jpg)
- Territory & Timeline Map Painter reference: [map pallet.jpg](file:///d:/D%20videos/project%20smart%20study/vibecoding/KALANTRA/map%20pallet.jpg)

---

## 1. Vision, Non-Negotiable Principles & Anti-Bias Design

Kalantra is an evidence-first, interactive 3D historical globe and causal timeline. It is built so readers from **every community, region, and belief system** can explore history without feeling targeted, dismissed, or lectured to by a political narrative.

### Four Core Architectural Pillars

1. **Evidence Under Every Node and Every Connection (Hard System Rule)**
   - Every **Event**, **Causal Connection (`cause -> effect`)**, **Person**, **Historical Realm Border**, and **Perspective** must carry at least one verified **Source** with specific locator metadata (page, folio, inscription ID, archive call number, ISBN/DOI, or archived URL + proof hash).
   - Enforced at **three layers**: UI form validation, server API Zod schemas, and PostgreSQL publishing triggers (`published = true` is rejected by the database if source rows are missing).

2. **Strict Separation of Archival Record vs. Community Perspectives**
   - Kalantra never presents contested belief or partisan interpretation as settled physical fact—and never mocks or deletes deeply held community traditions.
   - Every record card cleanly separates:
     - **Layer 1 — Documented Record:** Dates, coordinates, physical artifacts, treaties, and dated primary/secondary facts backed by citations.
     - **Layer 2 — Community & Historiographical Perspectives:** Fairly framed viewpoints (typically 2 or more, e.g., Community A vs. Community B, or School A vs. School B) explaining how each group understands the event or its causes.

3. **Reader Sovereignty ("Let People Keep Their Beliefs & Choose Where to Go")**
   - Kalantra shows all sides calmly and lets readers judge for themselves.
   - Readers get an explicit **Reading Lens Switcher** on contested events and across the timeline:
     - **Side-by-Side Comparison (Default):** Shows the Evidence Baseline at top, followed by Community/School Perspectives side-by-side with sources under each.
     - **Evidence Baseline Only:** Displays only high-consensus archival/archaeological facts and agreed links.
     - **Follow Perspective A / Follow Perspective B (User's Choice):** Readers can actively choose which perspective path to follow across connected causal arcs, record annotations, and "Remove-a-Cause" simulations—without hiding the underlying sources or imposing that lens on anyone else.

4. **Verified Submissions Only (Proof Before Publication)**
   - Anonymous, unverified users cannot publish or edit live history.
   - Only **Verified Contributors** (identity + charter agreement + trust tier) can upload proposed events, links, or perspectives, and **every upload requires proof and source-of-proof** before entering human moderation.

---

## 2. Functional Scope: Full Indian / Ancient Bharat History & Global Slots

### Core Release Scope: Complete Indian & Ancient Bharat Continuum (Since Earliest Known Evidence)
Kalantra launches as a full-chronology atlas of **India / Ancient Bharat from the earliest scientifically known human/hominin record to the present**, where **1857–1858 is simply one sub-period among all Indian eras**. The platform organizes Indian history across **eight continuous macro-eras** (with cross-border world events linked wherever connected):

| Macro-Era Slot | Approximate Span | Default Scrubber Granularity | Example Focus & Evidence Types |
| --- | --- | --- | --- |
| **1. Deep Prehistory: Paleolithic & Mesolithic** | Earliest known (`~2,000,000`–`7,000` BCE) | Deep Time (`Ma` / `ka` / Millennium) | Riwat (~2.0–1.9 Ma), Attirampakkam (~1.51 Ma Lower & ~385 ka Middle Paleolithic), Hathnora Narmada hominin, Jwalapuram, Bhimbetka tools & rock art (cosmogenic nuclide, OSL, ESR, stratigraphy) |
| **2. Neolithic, Early Farming & Indus–Sarasvati (Harappan)** | `~9,000` to `~1,300` BCE | Century / Decade (`circa`) | Lahuradewa, Mehrgarh, Burzahom, Bhirrana, Rakhigarhi, Harappa, Mohenjo-daro, Dholavira, Lothal, Kalibangan, Sinauli (radiocarbon C14, archaeobotany, paleo-river studies) |
| **3. Vedic, Epics, Iron Age & Mahajanapadas** | `~1,500` to `~322` BCE | Century / Decade (`circa`) | Early/Later Vedic corpus, Megalithic South India, Keeladi/Adichanallur, 16 Mahajanapadas, Buddhism & Jainism, Panini, Takshashila (textual, archaeological & multi-dating perspectives) |
| **4. Classical Empires & Sangam Age** | `~322` BCE to `550` CE | Decade / Year | Maurya, Sangam Chera–Chola–Pandya, Satavahana, Indo-Greek/Kushana, Gupta, Vakataka (Ashokan edicts, numismatics, inscriptions, foreign accounts) |
| **5. Early Medieval & Regional Kingdoms** | `550` to `1200` CE | Year / Decade | Chalukya, Pallava, Rashtrakuta, Pala, Gurjara-Pratihara, Chola maritime expansion, Kamarupa, Karkota Kashmir, Nalanda–Vikramashila |
| **6. Late Medieval, Bhakti & Early Modern** | `1200` to `1757` CE | Year | Delhi Sultanate, Vijayanagara, Gajapati, Ahom, Bhakti & Sufi movements, Mughal, Maratha Confederacy, Sikh Misls, Deccan Sultanates |
| **7. Colonial Era & Freedom Struggle** | `1757` to `1947` CE | Year / Month (auto-zooms to Month for dense crises like **1857–1858**) | Plassey, 1857–1858 Uprising, social reform movements, revolutionary & Gandhian mass movements, INA, 1947 Independence & Partition |
| **8. Republic of India** | `1947` CE to Present | Year / Month | Constitutional framing, princely integration, linguistic states, scientific/space milestones, contemporary civic history |

- **Regional Equity Across Bharat:** Every era curates balanced records across **North, South, East, West, Central, Northeast, Himalayan, and Maritime Overseas** regions so no region of India is marginalized.
- **Engineering Validation Slices:** During early coding (Phases 1–4), developers test against **three contrasting starter slices** simultaneously—**Deep Prehistory (`Ma`/`ka`)**, **Ancient Bharat (`BCE` `circa` / competing chronologies)**, and **1857–1858 (`Month`-level dense causal chains)**—before seeding all eight eras for launch.

### Built-In Global & Future Slots (Zero Redesign Needed Later)
While India (`IN`) + Indian-connected international corridors come first, the database, API, and UI include day-1 structural slots for almost all countries:
- **All Countries & Historical Polities:** `countries` registry (ISO-3166 + historical macro-regions) + `event_countries` many-to-many join + `countryScope` UI switcher.
- **Persons, Realms & Media Layers:** Full schema and UI toggle slots matching [image.jpg](file:///d:/D%20videos/project%20smart%20study/vibecoding/KALANTRA/image.jpg) (`Events`, `Persons`, `Realms`, `Media`) across every era.
- **Multilingual & Regional Script Slots:** `title_i18n` and `summary_i18n` JSONB columns + `Noto Serif Devanagari` and regional Indian/global script font slots.

---

## 3. Long-Term Tech Stack & Runtime Architecture

Built for **millions of historical records, multi-millennia global territories, pointer-first external citations, and citation-locked narrative synthesis**—using one ACID source of truth without premature microservices.

| Layer | Technology | Rationale & Long-Term Role |
| --- | --- | --- |
| **Language** | TypeScript (strict mode) + Python (optional NLI/GIS worker scripts) | Shared strict contracts across DB, causal graph engine, and UI |
| **Web App & API** | Next.js (App Router) + React | SSR/ISR caching, server validation, and protected moderation routes |
| **Client Fetch & State** | **TanStack Query** + **Zustand** | TanStack Query caches viewport/era chunks & prefetches adjacent periods; Zustand tracks timeline cursor, active Reading Lens, and Remove-a-Cause state |
| **3D Globe & Map** | **MapLibre GL JS v5+** (`type: 'globe'`) + **`@turf/turf`** | Native 3D globe, clustering, atmosphere, and spherical great-circle causal arcs |
| **Massive Historical Borders** | **PMTiles + Tippecanoe + `mapshaper`** on **Cloudflare R2** | Streams global multi-era realm boundaries directly to MapLibre's GPU via HTTP Range Requests (zero tile server, zero egress fees), layered under locked **Survey of India** master borders |
| **Primary Database & Graph** | **PostgreSQL 16/17** (Supabase / Neon / RDS) with **`PostGIS` + `pgvector` + `pg_trgm`** | Single ACID store: `PostGIS` spatial viewport queries, `pgvector` + `pg_trgm` fuzzy/semantic historical name search, and SQL Recursive CTEs for multi-hop causal graphs |
| **Pointer-First Source Resolvers** | **CrossRef/DOI, OpenLibrary/ISBN, Wikidata QID, IIIF Manifests, Wayback Machine API** | Points to external libraries, museum high-res IIIF scans, and archived URLs instead of hoarding raw copyrighted data dumps |
| **Object Storage** | **Cloudflare R2** (+ private Supabase bucket for pending moderation files) | Holds SHA-256 hashed proof excerpts (`proof_sha256`), compiled **PMTiles**, and verified public assets |
| **Async Job Queue & Cache** | **Inngest** or **Trigger.dev** + **Upstash Redis** | Reliable background jobs for DOI/Wayback resolution, PMTiles builds, story synthesis & rate-limiting |
| **Evidence-to-Story Engine** | **Closed-World LLM Synthesis + Deterministic Citation/Tone Verifier** | Composes readable *"how it actually happened"* reconstructions per baseline and per community perspective strictly from verified `evidence_claims` |
| **Validation, Auth & Ops** | **Zod**, **Supabase Auth / Clerk** (MFA + RBAC), **Sentry + OpenTelemetry** | End-to-end schema enforcement, contributor tiers, and production telemetry |
| **Hosting, Testing & CI** | **Vercel** + **GitHub Actions** + **Vitest** + **Playwright** | Continuous unit, graph, citation-coverage, RLS, and browser E2E verification |

### Optional Hyper-Scale Upgrade Path (Only If Telemetry Requires It)
- **Dedicated Search Engine (Typesense / Meilisearch):** Add if cross-lingual facet search outgrows Postgres `pg_trgm` + `pgvector`.
- **Read-Replica Graph Service (Apache AGE or Rust `petgraph` CSR):** Add only if deep global multi-hop causal queries exceed PostgreSQL Recursive CTE latency targets.

### Long-Term Data & Synthesis Flow

```text
External Sources (DOI / ISBN / Wikidata / IIIF Museums / Wayback / Uploaded Proof Excerpt)
        │  (Pointer + Locator + SHA-256)
        ▼
Verified Submission ─▶ Inngest / Trigger.dev Auto-Checks (DOI/URL/Wayback + Tone Lint)
        │
        ▼
PostgreSQL + PostGIS + pgvector  [events, evidence_claims, links, perspectives]
        │
        ▼  (Closed-World Synthesis Job)
Narrative Synthesizer ─▶ Sentence-Level Citation & Bias Verifier ─▶ 1–2 Human Reviewers Approve
        │
        ▼  (Transactional Publish + Cache Invalidation)
Cloudflare R2 (PMTiles) + Redis/ISR Edge ─▶ Browser (MapLibre v5 Globe + TanStack Query + Zustand)
        │
        └──▶ Spatial-Temporal Viewport Queries + Client-Side Scrubbing & Lens Switching
```

---

## 4. UI / UX Design System (Atlas Aesthetic & Reader Lens Flow)

### Visual Theme (Grounded in [image.jpg](file:///d:/D%20videos/project%20smart%20study/vibecoding/KALANTRA/image.jpg))

| Token | Hex | Usage |
| --- | --- | --- |
| `--bg-parchment` | `#F3E2BD` | Global canvas backdrop & subtle parchment vignette |
| `--bg-panel` | `#FBF5E8` | Floating cards, Record Card, Perspective cards (thin `#D8C59E` ink borders) |
| `--text-ink` | `#3B2A1E` | Primary typography, citations, headings |
| `--text-muted` | `#6E5846` | Secondary metadata, dates, archive numbers |
| `--accent-oxblood` | `#7A1F14` | Event flags, primary actions, active selections |
| `--accent-gold` | `#A47528` | Contested / Multi-perspective indicators & lens highlights |
| `--map-ocean` | `#2F6F8F` | Globe oceans |
| `--map-land` | `#DCEBC4` | Globe landmasses |
| `--map-arid` | `#F8EBC8` | Desert/arid relief highlights |

- **Typography:** `Cormorant Garamond` (headings, year badge), `EB Garamond` (body & historical accounts), `Noto Serif Devanagari` (Devanagari slot), monospace for archive/DOI codes.
- **Explicit Anti-Patterns (Never Build):** Neon glows, glassmorphism gradients, gamified stat tiles, or AI chat bubbles.
- **Branding:** Custom Kalantra astrolabe/chakra emblem in the top badge (never copy external logos or assets from reference screenshots).

### Desktop Spatial Layout (Matching [image.jpg](file:///d:/D%20videos/project%20smart%20study/vibecoding/KALANTRA/image.jpg))
1. **Center Viewport:** Full-bleed MapLibre 3D Globe with clustered oxblood flags (numbered badges when clustered), ring highlights on selected items, and geodesic curved causal lines.
2. **Top Center Badge:** `[Kalantra Emblem]  320 BCE` (or `May 1857` when zoomed into a dense period) + active **Era / Country Scope** (`Ancient Bharat · Classical` / `India`) & active **Reading Lens** pill (`All Perspectives` / `Evidence Only` / `Following: <Lens>`).
3. **Left Panel (`Travel to...`):**
   - Search box (`events`, `persons`, `realms`, `places`, `historical names`, `sources`).
   - Country & Era Jump selector (all 8 Indian/Bharat macro-eras active since earliest known prehistory; global country slots cleanly listed as upcoming/enabled per country).
   - Adaptive Scale toggle (`Deep Time Ma/ka` / `Millennium` / `Century` / `Year` / `Month`), automatically unlocking month-level granularity when zooming into dense periods such as `1857–1858` or `1942–1947`.
   - Piecewise / Logarithmic Vertical Timeline Scrubber (`~2.0 Ma BCE` through `2026 CE`), giving every epoch readable space rather than compressing millions of years into a pixel, while preserving the atlas scrubber aesthetic of [image.jpg](file:///d:/D%20videos/project%20smart%20study/vibecoding/KALANTRA/image.jpg).
4. **Right Top Panel (`Display...`):**
   - Checkboxes: `Events`, `Persons`, `Realms` (borders), `Media`, `Causal Arcs`, `Multi-Perspective Only`.
5. **Right Bottom Panel (`Explore...` -> Swaps to `Record Card`):**
   - Default: Scrollable list of events/persons/realms currently visible in date window & viewport.
   - On selecting any event, swaps cleanly into the **4-Tab Kalantra Record Card**:
     - **Tab 1 — Verified Evidence:** Neutral factual summary, exact/circa date, coordinates, primary & secondary citations with inline clickable source drawer.
     - **Tab 2 — Connected Events (Causes & Effects):** Incoming causes and outgoing effects. **Clicking any connection line opens its Causal Source Card** (`strength`, `supporting sources`, `challenging sources`). Includes the **"Simulate: Remove This Cause"** toggle.
     - **Tab 3 — Perspectives & Beliefs ("Judge for Yourself"):** Side-by-side comparison cards for every community/school perspective (`Community/School A`, `Community/School B`, or `N` perspectives). Each card displays:
       - Who holds this perspective (`held_by_label`)
       - Calm, fair summary of the belief/interpretation (`account_text`)
       - Dedicated evidence badge (`Archival Consensus`, `Scholarly Debate`, `Community Tradition / Faith`)
       - Clickable sources/texts supporting this perspective
       - Action button: **"Follow This Perspective"** (activates this perspective's lens across connected events and causal links, with a one-click reset to `All Perspectives`).
     - **Tab 4 — Provenance & Corrections:** Version history, verification sign-offs (e.g., *"Reviewed by 2 independent domain reviewers"*), and **"Suggest Evidence / Report Bias or Error"** button.
6. **Bottom-Right Utility Bar:** `Play/Pause Timeline`, `Fullscreen`, `Accessible List View` (full keyboard/screen-reader table fallback), `Editorial Charter & Sources`.
7. **Mobile Layout:** Globe on top (45%), compact horizontal timeline scrubber underneath, and swipe-up bottom sheets for `Travel to`, `Explore`, `Record Card`, and side-by-side/stacked `Perspectives`.

---

## 5. Complete Database Schema (PostgreSQL + PostGIS + pgvector)

All future-extension slots (`countries`, `eras`, `persons`, `realms`, `evidence_claims`, `narrative_reconstructions`, `perspectives`, `submissions`, `dispute_reports`) and spatial/vector extensions are provisioned in Migration 1 so zero breaking migrations occur at global scale.

```sql
create extension if not exists postgis;
create extension if not exists vector;
create extension if not exists pg_trgm;

-- ============================================================
-- 1. GEOGRAPHIC & CHRONOLOGICAL SLOTS (India Day-1 -> Global)
-- ============================================================

create table countries (
  code               text primary key, -- ISO 3166-1 alpha-2 e.g. 'IN', 'GB', 'AF'
  name               text not null,
  native_names       jsonb not null default '{}'::jsonb,
  enabled_in_ui      boolean not null default false,
  default_lat        double precision not null,
  default_lng        double precision not null,
  default_zoom       double precision not null default 4,
  display_order      int not null default 999
);

create table eras (
  id                  bigint generated always as identity primary key,
  slug                text unique not null,
  country_code        text references countries(code), -- NULL = global/cross-regional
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
  id                  bigint generated always as identity primary key,
  slug                text unique not null,
  name                text not null,
  name_i18n           jsonb not null default '{}'::jsonb,
  color_hex           text not null check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  start_year          int not null check (start_year <> 0),
  end_year            int check (end_year is null or end_year <> 0),
  primary_country_code text references countries(code),
  published           boolean not null default false
);

create table events (
  id                    bigint generated always as identity primary key,
  slug                  text unique not null,
  era_id                bigint references eras(id),
  title                 text not null,
  title_i18n            jsonb not null default '{}'::jsonb,
  summary_factual       text not null, -- strictly neutral archival/archaeological/physical facts
  summary_i18n          jsonb not null default '{}'::jsonb,
  event_type            text not null check (event_type in ('event','milestone','treaty','battle','cultural','scientific','archaeological_site')),
  start_year            int not null check (start_year <> 0),
  start_month           int check (start_month between 1 and 12),
  start_day             int check (start_day between 1 and 31),
  end_year              int check (end_year is null or end_year <> 0),
  end_month             int check (end_month between 1 and 12),
  end_day               int check (end_day between 1 and 31),
  circa_min_year        int check (circa_min_year is null or circa_min_year <> 0), -- uncertainty window for Ancient Bharat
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
  geom                  geometry(Point, 4326) generated always as (
                          ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
                        ) stored,
  historical_place_name text, -- e.g. 'Pataliputra', 'Dholavira', 'Hampi'
  location_name         text not null, -- modern place/district reference
  coordinate_precision  text not null default 'exact_site'
                        check (coordinate_precision in ('exact_site','settlement','region_approximate')),
  primary_country_code  text not null references countries(code),
  macro_region          text check (macro_region in ('north','south','east','west','central','northeast','himalayan','maritime_overseas','global')),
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
-- 3. SOURCES & PROOF LEDGER (Mandatory Under Everything)
-- ============================================================

create table sources (
  id                   bigint generated always as identity primary key,
  citation_key         text unique not null,
  author_or_creator    text not null,
  title                text not null,
  publication_archive  text, -- e.g. 'National Archives of India' / 'Oxford UP'
  year_published       int,
  kind                 text not null check (kind in (
                         'primary_archival','archaeological','epigraphic','numismatic',
                         'primary_chronicle','secondary_peer_reviewed',
                         'community_text','oral_tradition_record'
                       )),
  external_resolver    text not null default 'url'
                       check (external_resolver in ('doi','isbn','wikidata','iiif','archive_org','url','physical_archive')),
  isbn_or_doi          text,
  wikidata_qid         text, -- canonical entity/work pointer e.g. 'Q...'
  iiif_manifest_url    text, -- museum/archive IIIF viewer manifest (no raw media hoarding)
  archive_call_number  text,
  url                  text,
  wayback_url          text, -- auto-archived snapshot for link-rot protection
  link_status          text not null default 'ok' check (link_status in ('ok','archived','broken')),
  last_checked_at      timestamptz,
  proof_storage_path   text, -- SHA-256 verified excerpt in R2/private bucket
  proof_sha256         text, -- integrity hash of uploaded proof file
  license_status       text not null default 'reference_only',
  verified_by          uuid references auth.users(id),
  verified_at          timestamptz,
  created_at           timestamptz not null default now()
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
  geojson_url      text, -- fast draft / small-slice preview
  pmtiles_url      text, -- production Cloudflare R2 vector archive URL
  pmtiles_layer_id text,
  source_id        bigint not null references sources(id),
  page_or_folio    text not null,
  published        boolean not null default false
);

create table media_items (
  id           bigint generated always as identity primary key,
  event_id     bigint not null references events(id) on delete cascade,
  kind         text not null check (kind in ('map','inscription','manuscript','photograph','artifact')),
  title        text not null,
  storage_url  text not null,
  license      text not null,
  attribution  text not null,
  source_id    bigint not null references sources(id),
  published    boolean not null default false
);

-- ============================================================
-- 4. MULTI-PERSPECTIVE ENGINE & CAUSAL LINKS
-- ============================================================

create table perspective_groups (
  id           bigint generated always as identity primary key,
  slug         text unique not null,
  name         text not null, -- e.g. 'Colonial Archival Record', 'Regional Oral Tradition'
  description  text not null,
  country_code text references countries(code)
);

create table perspectives (
  id                      bigint generated always as identity primary key,
  event_id                bigint not null references events(id) on delete cascade,
  group_id                bigint references perspective_groups(id),
  perspective_category    text not null default 'historiographical'
                          check (perspective_category in ('historiographical','archaeological_interpretation','community_tradition','textual_chronology')),
  held_by_label           text not null, -- Community, tradition, or scholarly school name
  stance_summary          text not null, -- Concise 1-sentence label for comparison header
  account_text            text not null, -- Calm, fair presentation approved by steel-man standard
  proposed_start_year     int check (proposed_start_year is null or proposed_start_year <> 0), -- optional alternate dating in Ancient Bharat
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
  -- NULL = baseline shared causal link; non-NULL = causal branch followed under a chosen Perspective Lens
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

-- ============================================================
-- 4B. ATOMIC EVIDENCE CLAIMS & GROUNDED STORY SYNTHESIS
-- ============================================================

create table evidence_claims (
  id             bigint generated always as identity primary key,
  event_id       bigint not null references events(id) on delete cascade,
  perspective_id bigint references perspectives(id) on delete cascade, -- NULL = baseline physical fact
  claim_text     text not null,
  claim_order    int not null default 1,
  source_id      bigint not null references sources(id),
  page_or_folio  text not null,
  excerpt_quote  text,
  embedding      vector(1536), -- semantic search across multi-country claims
  published      boolean not null default false,
  created_at     timestamptz not null default now()
);

create table narrative_reconstructions (
  id                  bigint generated always as identity primary key,
  event_id            bigint not null references events(id) on delete cascade,
  perspective_id      bigint references perspectives(id) on delete cascade, -- NULL = baseline factual story
  narrative_markdown  text not null, -- synthesized "how it happened" strictly from verified claims
  citation_map        jsonb not null, -- maps each sentence/claim span -> evidence_claim_id + source_id
  ai_assisted         boolean not null default false,
  ai_disclosure_label text, -- India IT Rules 2026 transparency tag when AI assisted drafting
  verifier_score      double precision not null default 1.0 check (verifier_score between 0 and 1),
  status              text not null default 'draft' check (status in ('draft','verified','published')),
  reviewed_by         uuid[] not null default '{}',
  published_at        timestamptz
);

create index idx_events_geom on events using gist (geom);
create index idx_events_time on events (start_year, end_year, primary_country_code) where published = true;
create index idx_events_title_trgm on events using gin (title gin_trgm_ops);
create index idx_links_cause_effect on links (cause_id, effect_id) where published = true;

-- ============================================================
-- 5. VERIFIED CONTRIBUTORS, PROOF SUBMISSIONS & AUDIT TRAIL
-- ============================================================

create table contributor_profiles (
  user_id              uuid primary key references auth.users(id) on delete cascade,
  display_name         text not null,
  trust_tier           text not null default 'reader'
                       check (trust_tier in ('reader','verified_contributor','domain_reviewer','senior_moderator','admin')),
  verification_status  text not null default 'unverified'
                       check (verification_status in ('unverified','pending','verified','suspended')),
  affiliation_or_bio   text,
  expertise_countries  text[] not null default '{"IN"}',
  charter_accepted_at  timestamptz,
  approved_count       int not null default 0,
  rejected_count       int not null default 0,
  verified_at          timestamptz,
  verified_by          uuid references auth.users(id)
);

create table submissions (
  id                    bigint generated always as identity primary key,
  submitter_id          uuid not null references contributor_profiles(user_id),
  target_type           text not null check (target_type in ('event','link','perspective','person','realm_snapshot','correction')),
  target_id             bigint,
  sensitivity_tier      text not null default 'standard'
                        check (sensitivity_tier in ('standard','sensitive','highly_contested')),
  payload               jsonb not null, -- proposed entity + mandatory sources array
  proof_attachments     jsonb not null default '[]'::jsonb, -- storage paths + sha256 + archive refs
  auto_check_report     jsonb not null default '{}'::jsonb,
  status                text not null default 'pending_review'
                        check (status in ('draft','pending_review','needs_proof','second_review_required','approved','rejected')),
  reviewer_1_id         uuid references contributor_profiles(user_id),
  reviewer_1_decision   text check (reviewer_1_decision in ('approve','needs_proof','reject')),
  reviewer_1_note       text,
  reviewer_2_id         uuid references contributor_profiles(user_id), -- mandatory when sensitivity <> 'standard'
  reviewer_2_decision   text check (reviewer_2_decision in ('approve','needs_proof','reject')),
  reviewer_2_note       text,
  submitted_at          timestamptz not null default now(),
  decided_at            timestamptz
);

create table revision_history (
  id           bigint generated always as identity primary key,
  entity_type  text not null,
  entity_id    bigint not null,
  version      int not null,
  snapshot     jsonb not null,
  approved_by  uuid[] not null,
  created_at   timestamptz not null default now()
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
```

### Mandatory Database Proof Enforcement & Security Rules
- **Publish Guard Trigger:** Before `UPDATE` or `INSERT` sets `published = true` on `events`, `links`, `perspectives`, or `persons`, a `BEFORE INSERT OR UPDATE` PL/pgSQL trigger verifies `EXISTS (SELECT 1 FROM <entity>_sources WHERE <entity>_id = NEW.id)`. On `narrative_reconstructions`, publishing requires `verifier_score = 1.0`, valid `citation_map` coverage pointing only to published `evidence_claims`, and non-empty `reviewed_by`. Without linked verified sources, PostgreSQL raises an exception.
- **Row Level Security (RLS):**
  - Public (`anon` / `reader`): `SELECT` only where `published = true`; zero access to `submissions`, private `proof_storage_path` objects, or `contributor_profiles` private verification metadata.
  - `verified_contributor`: `INSERT` on `submissions` (`submitter_id = auth.uid()`) and upload proof excerpts to private Storage path `/proofs/<user_id>/<submission_id>/`. Cannot directly write to `events`, `links`, or `perspectives`.
  - `domain_reviewer` / `senior_moderator`: Read assigned submissions and proofs; write review decisions; trigger transactional publication only via a server-side Security-Definer RPC that checks quorum (`1` reviewer for `standard`, `2` distinct reviewers for `sensitive`/`highly_contested`) and appends a `revision_history` snapshot.

---

## 6. Verified Contributor & Non-Political Moderation Pipeline

### How Verification Works
1. **Sign-Up & Charter:** User authenticates (Supabase Auth + MFA) and explicitly signs the **Kalantra Evidence & Non-Political Neutrality Charter**.
2. **Identity & Credential Check:** User applies for `verified_contributor` via an onboarding form (verified email/phone, real name, optional academic/archival/community historian affiliation, and focus country/era). Reviewers approve `verification_status = 'verified'`.
3. **Probation Safeguard:** A newly verified contributor's first 3 approved submissions are flagged for closer source inspection; deliberate fabrication or sectarian/political abuse revokes `verification_status` to `'suspended'`.

### How Every Upload Is Vetted
1. **Mandatory Proof Submission Wizard:**
   - Rejects submission client-side and server-side unless every claimed event/link/perspective includes:
     - Source metadata (`author`, `title`, `year`, `kind`, `page_or_folio`)
     - Verifiable reference (`ISBN/DOI`, `archive_call_number`, verifiable `URL`, or uploaded scan/PDF excerpt hashed via SHA-256)
   - If the submission involves a community belief or contested narrative, the wizard asks whether it is a **Verified Archival Fact** or a **Community / Historiographical Perspective**—preventing users from overwriting neutral facts with partisan claims, or erasing another community's perspective.
2. **Automated Pre-Checks (before human queue):**
   - Duplicate check (matching date ±30 days and coordinates within 25 km).
   - Link health & archive URL verification.
   - **Neutrality & Tone Linter:** Flags loaded partisan adjectives, hate speech, or triumphalist framing, prompting the contributor to rephrase in calm, attributed language before submission.
3. **Human Review & Dual-Reviewer Quorum:**
   - Reviewer opens the proof file/link side-by-side with the proposed claim to confirm the source genuinely states what is claimed.
   - **Contested / Two-Community Rule:** For any `sensitive` or `highly_contested` event (or any edit modifying community perspectives), **2 independent reviewers** must approve. Reviewers verify that **every major community perspective represented is written calmly and fairly**—such that a thoughtful member of that community would agree their view was summarized honestly.
4. **Outcomes:** `approved` (publishes + logs `revision_history`), `needs_proof` (returns actionable note to contributor), or `rejected` (with transparent policy citation).

---

## 7. Core Algorithms & Engine Logic

### A. Chronology, Deep-Time Formatting, Uncertainty Ranges & Fade-by-Age (`src/lib/chronology/fade.ts`)
- **BCE/CE Math Without Year `0` & Deep-Time Scaling:** Convert calendar year `y` (32-bit `int` supporting down to `-2,000,000+`) to continuous astronomical timeline index (`y < 0 ? y + 1 : y`) so `-1` (`1 BCE`) advances by 1 step directly to `+1` (`1 CE`). Display deep dates cleanly by magnitude: `<= -1,000,000` $\rightarrow$ `c. X.XX Ma BCE`, `-999,999` to `-100,000` $\rightarrow$ `c. XXX ka BCE`, `-99,999` to `-1` $\rightarrow$ `BCE`, `>= 1` $\rightarrow$ `CE`—always accompanied by the `dating_method` badge (`Cosmogenic`, `OSL`, `C14`, `Epigraphic`, `Archival`).
- **Piecewise Multi-Epoch Scrubber Mapping:** Maps slider position `0..1` across the 8 eras using piecewise/logarithmic era weights so users can scrub smoothly from ~2.0 Ma Paleolithic India down to month-by-month 1857 without losing precision.
- **Circa & Competing Ancient Datings:** Events with `circa_min_year`..`circa_max_year` remain visible (with a confidence band) across their uncertainty window. When a reader selects a Perspective Lens specifying `proposed_start_year` / `proposed_circa_*`, the timeline positions/highlights that event using the chosen lens's chronology while showing the baseline archaeological window underneath.
- **Adaptive Era Fade Calculation:**
  - **Month Mode (dense crises e.g., 1857–1858, 1942–1947):** `ageMonths = cursorTotalMonths - eventEndTotalMonths`; `opacity = Math.max(0.25, 1 - ageMonths / 12)`.
  - **Year / Century / Deep-Time Mode:** `opacity = Math.max(0.25, 1 - ageYears / era.fade_window_years)` (e.g., `50` years for modern eras, `250` for Classical/Medieval, `1,000` for Neolithic/Harappan, `500,000` for Paleolithic).
  - **Active Focus Override:** The selected event, its direct causes, and its direct effects always render at `opacity = 1.0`.

### B. Perspective-Aware Causal Graph & "Remove-a-Cause" (`src/lib/graph/causalGraph.ts`)
- **Lens Graph Construction:**
  - Filter `links` based on active `readingLens`:
    - `evidence_only`: `links` where `perspective_id IS NULL` and `strength IN ('strong', 'moderate')`.
    - `all_perspectives` (default): all baseline links (`perspective_id IS NULL`) + clearly badged perspective links (`perspective_id IS NOT NULL`).
    - `perspective:<groupId_or_id>`: baseline links + causal links belonging to the reader's chosen perspective, hiding conflicting perspective-only forks unless toggled back on.
- **Remove-a-Cause Traversal:**
  - User removes event $u$. Run breadth-first forward propagation along active outgoing edges while maintaining a `visited` set so historical cycles/feedback loops never infinite-loop.
  - For every downstream event $v$:
    - Count `originalCauses` vs `activeRemainingCauses`.
    - If `activeRemainingCauses === 0` and `originalCauses > 0` $\rightarrow$ badge **`No recorded support left (in selected lens)`**.
    - If `0 < activeRemainingCauses < originalCauses` $\rightarrow$ badge **`Support weakened (k of n causes remain)`**.
  - Always display Kalantra's interpretive disclaimer: *"Removing a cause tests recorded historiographical links within the active lens—not a claim that an outcome could not have happened via unrecorded causes."*

### C. Closed-World Evidence-to-Story Synthesis (`src/lib/narrative/synthesizer.ts`)
1. **Closed-World Evidence Assembly:** Gather only verified `evidence_claims`, causal `links`, and `sources` for the target event—separated cleanly into the **Physical/Archival Baseline** (`perspective_id IS NULL`) and each **Community/School Perspective** (`perspective_id`).
2. **Grounded Narrative Generation:** An Inngest/Trigger.dev background job formats or AI-drafts the chronological narrative (*"how it actually happened"*) strictly from those claims using structured JSON outputs—never pulling unverified outside facts.
3. **Deterministic Citation & Tone Verification:** A post-processor enforces `100%` sentence-to-`evidence_claim_id` coverage, blocks unsupported assertions, runs the neutrality/anti-partisan tone guard, and computes `verifier_score`.
4. **Human Approval & Labeling:** Reviewers approve the narrative alongside its citations before publication (`status = 'published'`). Any AI-assisted synthesis carries an automatic `ai_disclosure_label` for IT Rules transparency.

---

## 8. Internal Territory & Border Painter Studio (`/studio/maps`)

Inspired directly by [map pallet.jpg](file:///d:/D%20videos/project%20smart%20study/vibecoding/KALANTRA/map%20pallet.jpg), Phase 6 adds an internal cartography editor so verified historical cartographers can author changing kingdom/empire/state borders across eras without hand-coding raw GeoJSON vertices:

- **Layout:** Left panel shows `Date | Event` feed with `Play (4x)` timeline scrubbing; main canvas renders clickable historical sub-provinces (`Mercator` / `Equirectangular` projection toggle); top toolbar holds the **Realm Color Palette**, **`Single Fill`**, and **`Lasso Fill`** brushes; bottom-right shows the active Realm Legend.
- **Survey of India Compliance Guard:** India's outer international boundary geometry is locked from an official **Survey of India (SOI)**-compliant dataset and rendered as the authoritative master boundary layer, overriding generic third-party base-map borders.
- **Export Pipeline:** Saving a period snapshot dissolves selected `province_ids` into simplified TopoJSON/GeoJSON (`mapshaper`), compiles vector tiles (`tippecanoe` -> `.pmtiles`), binds a mandatory territorial source citation (`realm_snapshots.source_id`), and publishes to Cloudflare R2 (HTTP Range Requests) for zero-egress client-side globe rendering.

---

## 9. Compliance, Licensing & Legal Safeguards (India & Global)

1. **India External Boundaries:** Validate both custom GeoJSON overlays AND the underlying MapLibre base style tiles so no third-party base layer depicts non-compliant borders in or around India.
2. **India IT Rules & 2026 Amendments Readiness (Before Opening Public Submissions):**
   - Publish **Terms of Use**, **Privacy Policy**, **Editorial Neutrality Charter**, and a named **Grievance Officer** contact channel.
   - Support the **7-day grievance resolution SLA** (`dispute_reports.sla_due_at`) and fast-track **3-hour escalation workflow** for statutory takedown orders.
   - Enforce mandatory **AI-generated / synthetic media disclosure tags** on any uploaded visual/text submission where AI tooling is used (never permitting AI-fabricated sources!).
   - Obtain formal Indian legal review before enabling open public uploads across community-sensitive historical topics.
3. **Open Licensing Audit:** Record license & attribution metadata (`ODbL`, `CC-BY`, `Public Domain`, or `Citation-Only`) on every map dataset, manuscript image, font, and dataset before public release.

---

## 10. Phased Build Schedule & Verification Gates

| Phase | Target | Key Deliverables | Exit Criteria / Tests |
| --- | --- | --- | --- |
| **0. Charter & Multi-Epoch Validation Corpus** | Weeks 1–2 | Editorial Charter, Perspective Parity Rubric, SOI boundary verification, 8-era India/Bharat taxonomy, plus 3 starter slices: **Deep Prehistory (`Ma`/`ka`)**, **Ancient Bharat (`BCE` `circa`)**, and **1857–1858 (`Month`-level)** with multi-perspective cases | History/archaeology educators & neutral reviewers validate sources, deep-time/circa ranges & perspective parity |
| **1. Foundation & DB** | Week 3 | Next.js + TS + Tailwind + TanStack Query + Postgres (`PostGIS`, `pgvector`, `pg_trgm`) + Cloudflare R2 + Inngest/Trigger.dev + Upstash Redis; full schema (all 8 eras, `dating_method`, `evidence_claims`, `narrative_reconstructions` & global slots) + RLS + DB source triggers | DB rejects publishing any event, link, perspective, or narrative without verified sources; spatial/vector indexes active |
| **2. Core Engines & Resolvers** | Week 4 | `chronology.ts` (no-year-0 BCE/CE, `Ma`/`ka` formatting, piecewise scrubber math & `circa` ranges), `fade.ts`, `causalGraph.ts` (Remove-a-Cause), `perspectiveFilter.ts`, external DOI/ISBN/Wikidata/IIIF/Wayback resolvers & citation verifier | 100% Vitest pass on cycles, multiple causes, `Ma`/`ka` -> `CE` transitions, `circa` windows, lens switching & citation coverage |
| **3. 3D Atlas & Multi-Era Timeline** | Weeks 5–6 | MapLibre v5 3D globe, parchment tokens, SOI boundary overlay, PMTiles border layer on R2, clustered markers, PostGIS viewport+time API + TanStack Query caching, `Travel to` piecewise `~2.0 Ma BCE`–`2026 CE` scrubber | Timeline scrub from ~2.0 Ma BCE to 2026 CE runs at 60fps with spatial caching; PMTiles stream smoothly via Range requests |
| **4. Evidence, Story & Lenses UI** | Weeks 7–8 | Curved great-circle causal arcs, Causal Evidence Drawer, 4-tab Record Card (with sentence-cited *"How It Happened"* reconstructions + IIIF artifact viewer), side-by-side Perspectives + **"Follow This Perspective"** switcher, accessible List View & mobile sheets | Clicking any arc or story sentence opens its underlying source; switching perspective updates story, causal path & simulation |
| **5. Verified Uploads, Story Pipeline & Review** | Weeks 9–11 | Contributor verification workflow, Proof Upload Wizard (with SHA-256 hash, DOI/IIIF/Wayback resolver & tone lint), async closed-world Story Synthesizer job, Reviewer Workbench with 2-reviewer quorum, `revision_history` & `dispute_reports` | Unverified upload blocked; missing proof blocked; ungrounded narrative rejected by verifier; 2-reviewer rule enforced on `sensitive` items |
| **6. Cartographer Map Studio** | Weeks 12–13 | `/studio/maps` province painter (`Single Fill` / `Lasso Fill`, color palette, timeline preview, `mapshaper` + `tippecanoe` PMTiles exporter to R2) | Cartographer can paint & export sourced PMTiles realm snapshots across Ancient, Medieval & Colonial India |
| **7. Full Bharat Corpus Seeding & Beta Launch** | Weeks 14–16 | Seed all **8 Indian & Ancient Bharat macro-eras** (from earliest known Paleolithic evidence through Modern India) across all Indian regions + realm border snapshots; Playwright E2E suite, RLS audit, IT Rules compliance pages & Vercel production launch | Every Indian era browsable end-to-end with sourced events, links & stories; all E2E, mobile & WCAG AA tests green |
| **8. Global Country Expansion** | Post-Beta | **8a:** Enable Hindi (`Noto Serif Devanagari`) & regional Indian script translations via `*_i18n` slots.<br>**8b:** Activate global `countries` slots one region at a time (starting with connected trade/cultural corridors: Central Asia, Persia, Sri Lanka, Nepal, SE Asia, China, Europe, Africa, Americas) as domain reviewers & compliant borders are onboarded.<br>**8c:** Add Typesense/Meilisearch or read-only Apache AGE / Rust CSR graph service only if measured traffic exceeds Postgres thresholds. | Each new country activates cleanly using existing DB, PMTiles & UI slots with zero schema rewrite |

---

## 11. Target Repository Blueprint

```text
kalantra/
├── src/
│   ├── app/
│   │   ├── page.tsx                        # Main 3D Atlas & Timeline Workspace
│   │   ├── contribute/page.tsx             # Verified Contributor Onboarding & Proof Wizard
│   │   ├── review/page.tsx                 # Dual-Reviewer Moderation Workbench
│   │   ├── studio/maps/page.tsx            # Territory & Border Painter Studio (Admin)
│   │   ├── charter/page.tsx                # Neutrality Charter, Evidence Rubric & Legal/Grievance
│   │   └── api/
│   │       ├── periods/[slug]/route.ts     # Cached era bundle API
│   │       ├── viewport/route.ts           # PostGIS spatial-temporal viewport query API
│   │       ├── submissions/route.ts        # Zod-validated verified upload endpoint
│   │       ├── reviews/route.ts            # Quorum decision & transactional publish RPC
│   │       └── reports/route.ts            # Error / bias / SLA grievance endpoint
│   ├── components/
│   │   ├── globe/                          # MapLibre v5 3D globe, SOI borders, clusters, curved arcs
│   │   ├── panels/                         # TravelToPanel, DisplayPanel, ExploreList, ListView
│   │   ├── record/                         # 4-Tab RecordCard, CausalDrawer, RemoveCauseBanner
│   │   ├── perspectives/                   # SideBySideCompare, ReadingLensSwitcher, EvidenceBadge
│   │   ├── submissions/                    # ProofUploader, CitationForm, ToneLintNotice
│   │   └── studio/                         # ProvinceCanvas, ColorPalette, LassoTool, TimelinePlay
│   ├── lib/
│   │   ├── chronology/                     # BCE/CE year math, month/era steppers, fade.ts
│   │   ├── graph/                          # causalGraph.ts (Remove-a-Cause), perspectiveFilter.ts
│   │   ├── geo/                            # Great-circle arc densifier, SOI boundary & PMTiles loader
│   │   ├── narrative/                      # Closed-world story synthesizer & sentence citation verifier
│   │   ├── resolvers/                      # CrossRef/DOI, OpenLibrary, Wikidata, IIIF & Wayback connectors
│   │   └── validation/                     # Zod schemas for events, links, claims, perspectives, proofs
│   ├── jobs/                               # Inngest / Trigger.dev async workflows (resolve, archive, synthesize, tile)
│   └── store/
│       └── useAtlasStore.ts                # Zustand global state (cursor, lens, selection, toggles)
├── supabase/
│   ├── migrations/                         # 001_schema_and_slots.sql, 002_rls_and_proof_triggers.sql
│   └── seed/                               # 8-era India/Bharat seed datasets (Deep Prehistory through Modern India)
├── data/
│   ├── borders/                            # SOI-verified India boundary + simplified period GeoJSONs
│   └── provinces/                          # Base province polygons for Map Studio
└── tests/
    ├── unit/                               # Vitest (graph cycles, BCE/CE, lens logic, fade math)
    └── e2e/                                # Playwright (globe render, arc sources, perspective lens, RLS)
```
