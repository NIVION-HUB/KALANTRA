export type SourceKind =
  | "primary_archival"
  | "archaeological"
  | "epigraphic"
  | "numismatic"
  | "primary_chronicle"
  | "secondary_peer_reviewed"
  | "community_text"
  | "oral_tradition_record";

export type ExternalResolver =
  | "doi"
  | "isbn"
  | "wikidata"
  | "iiif"
  | "archive_org"
  | "url"
  | "physical_archive";

export type DatingMethod =
  | "archival_record"
  | "epigraphic"
  | "numismatic"
  | "radiocarbon_c14"
  | "luminescence_osl"
  | "cosmogenic_esr"
  | "stratigraphy"
  | "textual_tradition"
  | "oral_tradition";

export type DatePrecision =
  | "day"
  | "month"
  | "year"
  | "decade"
  | "century"
  | "millennium"
  | "circa"
  | "geological_ka_ma";

export type EvidenceGrade =
  | "archival_consensus"
  | "scholarly_debated"
  | "community_tradition_or_belief";

export type PerspectiveCategory =
  | "historiographical"
  | "archaeological_interpretation"
  | "community_tradition"
  | "textual_chronology";

export type SensitivityTier = "standard" | "sensitive" | "highly_contested";

export type MacroRegion =
  | "north"
  | "south"
  | "east"
  | "west"
  | "central"
  | "northeast"
  | "himalayan"
  | "maritime_overseas"
  | "global";

export type Granularity =
  | "month"
  | "year"
  | "decade"
  | "century"
  | "millennium"
  | "deep_time";

export interface CountrySlot {
  code: string;
  name: string;
  nativeNames: Record<string, string>;
  enabledInUi: boolean;
  defaultLat: number;
  defaultLng: number;
  defaultZoom: number;
  displayOrder: number;
}

export interface EraRecord {
  id: number;
  slug: string;
  countryCode: string | null;
  title: string;
  startYear: number;
  endYear: number;
  defaultGranularity: Granularity;
  fadeWindowYears: number;
  displayOrder: number;
}

export interface SourceRecord {
  id: number;
  citationKey: string;
  authorOrCreator: string;
  title: string;
  publicationArchive?: string | null;
  yearPublished?: number | null;
  kind: SourceKind;
  externalResolver: ExternalResolver;
  isbnOrDoi?: string | null;
  wikidataQid?: string | null;
  iiifManifestUrl?: string | null;
  archiveCallNumber?: string | null;
  url?: string | null;
  waybackUrl?: string | null;
  linkStatus: "ok" | "archived" | "broken";
  proofSha256?: string | null;
}

export interface CitationAttachment {
  sourceId: number;
  pageOrFolio: string;
  excerptQuote?: string | null;
  stance: "supports" | "contextualizes" | "disputes" | "challenges";
  claimScope?: "date" | "location" | "fact_summary" | "casualties" | "general";
}

export interface PerspectiveRecord {
  id: number;
  eventId: number;
  groupSlug: string;
  perspectiveCategory: PerspectiveCategory;
  heldByLabel: string;
  stanceSummary: string;
  accountText: string;
  proposedStartYear?: number | null;
  proposedCircaMinYear?: number | null;
  proposedCircaMaxYear?: number | null;
  evidenceGrade: EvidenceGrade;
  displayOrder: number;
  sources: CitationAttachment[];
}

export interface EvidenceClaim {
  id: number;
  eventId: number;
  perspectiveId: number | null;
  claimText: string;
  claimOrder: number;
  sourceId: number;
  pageOrFolio: string;
  excerptQuote?: string | null;
}

export interface NarrativeCitationSpan {
  sentenceIndex: number;
  text: string;
  claimIds: number[];
  sourceIds: number[];
}

export interface NarrativeReconstruction {
  id: number;
  eventId: number;
  perspectiveId: number | null;
  narrativeMarkdown: string;
  citationMap: NarrativeCitationSpan[];
  aiAssisted: boolean;
  aiDisclosureLabel?: string | null;
  verifierScore: number;
  status: "draft" | "verified" | "published";
}

export interface EventRecord {
  id: number;
  slug: string;
  eraId: number;
  title: string;
  titleI18n?: Record<string, string>;
  summaryFactual: string;
  eventType:
    | "event"
    | "milestone"
    | "treaty"
    | "battle"
    | "cultural"
    | "scientific"
    | "archaeological_site";
  startYear: number;
  startMonth?: number | null;
  startDay?: number | null;
  endYear?: number | null;
  endMonth?: number | null;
  endDay?: number | null;
  circaMinYear?: number | null;
  circaMaxYear?: number | null;
  datePrecision: DatePrecision;
  datingMethod: DatingMethod;
  latitude: number;
  longitude: number;
  historicalPlaceName?: string | null;
  locationName: string;
  coordinatePrecision: "exact_site" | "settlement" | "region_approximate";
  primaryCountryCode: string;
  countryCodes: string[];
  macroRegion: MacroRegion;
  realmId?: number | null;
  realmName?: string | null;
  sensitivityTier: SensitivityTier;
  isContested: boolean;
  publishedVersion: number;
  reviewerCount: number;
  sources: CitationAttachment[];
  perspectives: PerspectiveRecord[];
  claims: EvidenceClaim[];
  narratives: NarrativeReconstruction[];
}

export interface CausalLinkRecord {
  id: number;
  causeId: number;
  effectId: number;
  explanationFactual: string;
  strength: "strong" | "moderate" | "disputed";
  perspectiveId: number | null;
  perspectiveGroupSlug?: string | null;
  sources: CitationAttachment[];
}

export interface PersonRecord {
  id: number;
  slug: string;
  name: string;
  birthYear?: number | null;
  deathYear?: number | null;
  summaryFactual: string;
  latitude?: number | null;
  longitude?: number | null;
  primaryCountryCode: string;
  sources: CitationAttachment[];
}

export interface RealmRecord {
  id: number;
  slug: string;
  name: string;
  colorHex: string;
  startYear: number;
  endYear?: number | null;
  primaryCountryCode: string;
  sourceId: number;
  pageOrFolio: string;
}

export interface MediaRecord {
  id: number;
  eventId: number;
  kind: "map" | "inscription" | "manuscript" | "photograph" | "artifact";
  title: string;
  iiifOrExternalUrl: string;
  license: string;
  attribution: string;
  sourceId: number;
}

export type ReadingLens =
  | { mode: "all_perspectives" }
  | { mode: "evidence_only" }
  | { mode: "perspective"; groupSlug: string; label: string };
