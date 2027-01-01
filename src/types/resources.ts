export type SstCategoryId =
  | "coal"
  | "gold"
  | "silver_zinc"
  | "iron_ore"
  | "copper_bauxite"
  | "diamond_gems"
  | "uranium_atomic"
  | "oil_gas"
  | "hydro_dam"
  | "solar_renewable"
  | "steel_industry"
  | "ports_transport"
  | "heritage_sites";

export interface SstCategoryMeta {
  id: SstCategoryId;
  label: string;
  shortLabel: string;
  group:
    | "Minerals & Mines"
    | "Energy & Water"
    | "Industry & Ports"
    | "Heritage";
  color: string;
  badgeText: string;
}

export interface ResourceSourceRef {
  provider: "wikidata" | "openstreetmap" | "usgs" | "wikipedia" | "official_ref";
  label: string;
  url: string;
  recordId: string;
  lastModifiedAt?: string | null;
  retrievedAt: string;
}

export interface ScrapedResourceRecord {
  id: string;
  name: string;
  category: SstCategoryId;
  commodities: string[];
  latitude: number;
  longitude: number;
  stateOrRegion?: string | null;
  countryCode: string;
  operator?: string | null;
  outputOrCapacity?: string | null;
  description?: string | null;
  dataYear: number;
  lastModifiedAt?: string | null;
  fetchedAt: string;
  sources: ResourceSourceRef[];
}

export interface ResourcesApiResponse {
  dataYear: number;
  countryCode: string;
  fetchedAt: string;
  fromCache: boolean;
  sourceCounts: {
    wikidata: number;
    openstreetmap: number;
    usgs: number;
  };
  warnings: string[];
  resources: ScrapedResourceRecord[];
}
