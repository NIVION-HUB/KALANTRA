# Kalantra

**Evidence-First Interactive 3D Historical Globe & Multi-Perspective Causal Atlas**

Kalantra is an interactive 3D historical globe and causal timeline starting with **all known Indian and Ancient Bharat history**—from Lower Paleolithic horizons (~2.0–1.51 Ma BCE) through Indus–Sarasvati, Vedic & Mahajanapada periods, Classical & Sangam empires, Medieval kingdoms, the Colonial era (including 1857–1858), and Modern India—engineered from day one with multi-country and multilingual slots for global history.

---

## Core Principles

1. **Evidence Under Every Node & Connection**  
   Every event, causal link (`cause -> effect`), historical person, realm boundary, and community perspective requires verifiable citations (DOI, ISBN, Archive Call Number, Wikidata QID, IIIF manifest, or SHA-256 hashed proof excerpt). PostgreSQL publish triggers prevent unsourced records from being published.
2. **Zero Political Editorializing**  
   Archival, epigraphic, and archaeological records are strictly separated from interpretations. Neutrality linting and human review block partisan or inflammatory phrasing.
3. **Multi-Community Perspectives & Reader Sovereignty**  
   When communities or historiographical schools hold distinct accounts (or differing ancient datings), Kalantra displays them calmly side-by-side with their own sources and evidence grades (`Archival / Epigraphic Consensus`, `Scholarly Debated`, or `Community Tradition / Faith`). Readers can compare views or select **"Follow This Perspective"** as an active Reading Lens across connected causal paths.
4. **Verified Submissions Only**  
   Contributors must accept the Kalantra Neutrality & Evidence Charter and attach verifiable source locators before submitting proposals. Contested or sensitive records require a **two-reviewer quorum**.

---

## Implemented Features

- **3D Globe & Atlas Interface (`/`):**
  - Built on **MapLibre GL JS v5** (`projection: 'globe'`) in a parchment-and-oxblood atlas palette.
  - Clustered markers, spherical great-circle causal arcs (`solid` for baseline links, `dashed` for perspective-specific forks), and dynamic fade-by-age.
  - **Piecewise Multi-Epoch Scrubber (`Travel to...`):** Smoothly navigates from Deep Prehistory (`Ma`/`ka`) through `BCE`, `CE`, and `Month`-level zoom (such as 1857–1858) using year-0-free chronology math and `circa` uncertainty ranges.
  - **4-Tab Record Card (`Explore...`):**
    1. **Evidence:** Factual summary, scientific/archival dating method badge, sentence-cited narrative reconstruction, and clickable source references.
    2. **Links & Remove-a-Cause:** Incoming causes and outgoing effects plus a cycle-safe counterfactual explorer marking downstream events as *Support weakened* or *No recorded support left* within the active lens.
    3. **Views (Perspectives & Beliefs):** Side-by-side community/school interpretations with **"Follow This Perspective"** lens switching and optional perspective-specific chronologies.
    4. **Audit:** Reviewer quorum metadata and an SLA-tracked correction/bias reporting form (`/api/reports`).
  - **Accessible List View:** Full keyboard-navigable chronological table modal for screen readers and low-bandwidth connections.
- **Verified Proof Upload Portal (`/contribute`):** Guided submission form backed by Zod validation (`EventSubmissionSchema`) and neutrality tone linting (`/api/submissions`).
- **Editorial Charter & Governance (`/charter`):** Public evidence rubric, boundary compliance policy, and grievance guidelines.
- **PostgreSQL + PostGIS + `pgvector` Database Schema (`supabase/`):** Migration files with spatial/vector indexes, source-enforcement triggers, Row Level Security across 23 tables, and dual-reviewer quorum RPC (`record_submission_review`).

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict mode)
- **State & Data Fetching:** Zustand + TanStack Query
- **3D Mapping:** MapLibre GL JS v5 + PMTiles support + custom spherical great-circle arc builder
- **Styling:** Tailwind CSS
- **Validation:** Zod
- **Database Schema:** PostgreSQL with PostGIS, `pgvector`, `pg_trgm`, and Supabase client integration
- **Testing:** Vitest

---

## Getting Started

### Prerequisites

- Node.js `20+` (developed on Node `v22`)
- npm

### 1. Install & Run Locally

Kalantra runs out of the box with its built-in 8-epoch validation corpus (`src/data/seedCorpus.ts`), so no remote credentials are required to preview the app locally:

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### 2. Available Scripts

```bash
npm run dev        # Start Next.js development server
npm run build      # Build production bundle
npm run start      # Run compiled production server
npm run typecheck  # Run TypeScript compiler check (tsc --noEmit)
npm test           # Run Vitest unit tests
npm run lint       # Run Next.js ESLint checks
```

### 3. Optional Supabase / PostgreSQL Setup

1. Copy `.env.example` to `.env.local` and fill in your Supabase keys:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   ```
2. Apply migrations in order against your Supabase/PostgreSQL instance:
   - `supabase/migrations/001_schema_and_slots.sql`
   - `supabase/migrations/002_rls_and_proof_triggers.sql`
   - `supabase/seed/001_indian_eras_and_countries.sql`

---

## Repository Structure

```text
.
├── KALANTRA_FINAL_IMPLEMENTATION_PLAN.md  # Full architecture, schema & phased roadmap
├── src/
│   ├── app/
│   │   ├── page.tsx                       # Main 3D Atlas & Timeline Workspace
│   │   ├── contribute/page.tsx            # Verified Contributor Proof Portal
│   │   ├── charter/page.tsx               # Editorial Charter & Governance
│   │   └── api/
│   │       ├── periods/[slug]/route.ts    # Era, event, link & source API
│   │       ├── submissions/route.ts       # Proof-gated submission validation API
│   │       └── reports/route.ts           # Bias/correction/grievance SLA endpoint
│   ├── components/
│   │   ├── globe/AtlasGlobe.tsx           # MapLibre v5 3D globe, clusters & arcs
│   │   └── panels/                        # TravelTo, Display, Record Card & List View
│   ├── data/seedCorpus.ts                 # 8-epoch India/Bharat starter corpus
│   ├── lib/
│   │   ├── chronology/fade.ts             # Year-0-free BCE/CE, Ma/ka & adaptive fade
│   │   ├── geo/greatCircle.ts             # Spherical SLERP great-circle arc densifier
│   │   ├── graph/causalGraph.ts           # Lens filtering & cycle-safe Remove-a-Cause
│   │   ├── narrative/synthesizer.ts       # Citation verifier & neutrality tone linter
│   │   ├── supabase/client.ts             # Optional Supabase client initializer
│   │   └── validation/submission.ts       # Zod schemas requiring source locators
│   ├── store/useAtlasStore.ts             # Zustand atlas & Reading Lens state
│   └── types/kalantra.ts                  # Shared TypeScript domain contracts
├── supabase/
│   ├── migrations/                        # Schema, PostGIS/pgvector, triggers & RLS
│   └── seed/                              # Initial Indian eras & global country slots
└── tests/unit/engines.test.ts             # Vitest core engine & validator tests
```

---

## Roadmap & Compliance Notes

See [KALANTRA_FINAL_IMPLEMENTATION_PLAN.md](./KALANTRA_FINAL_IMPLEMENTATION_PLAN.md) for the full roadmap, including upcoming phases:
- Dual-reviewer Moderation Workbench (`/review`)
- Cartographer Territory & Border Painter Studio (`/studio/maps`) exporting simplified PMTiles snapshots
- Full 8-era India/Bharat corpus expansion followed by global country slot activation
- Playwright end-to-end browser verification

**Compliance Before Public Deployment:**
- Ensure all Indian external boundary layers and base map tiles conform strictly to official **Survey of India** depictions before publishing geographic border overlays.
- Verify licensing/attribution for any added map datasets, archival media, or fonts, and configure grievance officer details required under applicable Indian IT Rules before opening public uploads.

---

## License

**All Rights Reserved** — see [LICENSE](./LICENSE). No permission is granted to use, copy, modify, or redistribute this codebase without prior written permission from the copyright holder. Historical citations, external archives, map boundary datasets, and third-party media remain subject to their respective source attributions and licenses.
