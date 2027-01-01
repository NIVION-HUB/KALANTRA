import type { SstCategoryId, SstCategoryMeta } from "@/types/resources";

export const SST_CATEGORIES: SstCategoryMeta[] = [
  {
    id: "coal",
    label: "Coal Mines & Lignite",
    shortLabel: "Coal",
    group: "Minerals & Mines",
    color: "#1F2937",
    badgeText: "C",
  },
  {
    id: "gold",
    label: "Gold Mines & Fields",
    shortLabel: "Gold",
    group: "Minerals & Mines",
    color: "#D97706",
    badgeText: "Au",
  },
  {
    id: "silver_zinc",
    label: "Silver, Lead & Zinc",
    shortLabel: "Silver/Zn",
    group: "Minerals & Mines",
    color: "#64748B",
    badgeText: "Ag",
  },
  {
    id: "iron_ore",
    label: "Iron Ore & Manganese",
    shortLabel: "Iron Ore",
    group: "Minerals & Mines",
    color: "#9A3412",
    badgeText: "Fe",
  },
  {
    id: "copper_bauxite",
    label: "Copper, Bauxite & Mica",
    shortLabel: "Copper/Al",
    group: "Minerals & Mines",
    color: "#C2410C",
    badgeText: "Cu",
  },
  {
    id: "diamond_gems",
    label: "Diamond & Gemstones",
    shortLabel: "Diamond",
    group: "Minerals & Mines",
    color: "#0284C7",
    badgeText: "♦",
  },
  {
    id: "uranium_atomic",
    label: "Uranium & Nuclear Power",
    shortLabel: "Atomic",
    group: "Energy & Water",
    color: "#4D7C0F",
    badgeText: "U",
  },
  {
    id: "oil_gas",
    label: "Petroleum & Natural Gas",
    shortLabel: "Oil & Gas",
    group: "Energy & Water",
    color: "#0F172A",
    badgeText: "Oil",
  },
  {
    id: "hydro_dam",
    label: "Hydroelectric & Dams",
    shortLabel: "Hydro/Dams",
    group: "Energy & Water",
    color: "#0369A1",
    badgeText: "H₂O",
  },
  {
    id: "solar_renewable",
    label: "Solar & Wind Parks",
    shortLabel: "Solar/Wind",
    group: "Energy & Water",
    color: "#EA580C",
    badgeText: "☀",
  },
  {
    id: "steel_industry",
    label: "Steel & Heavy Industry",
    shortLabel: "Steel",
    group: "Industry & Ports",
    color: "#475569",
    badgeText: "⚙",
  },
  {
    id: "ports_transport",
    label: "Major Ports & Harbours",
    shortLabel: "Ports",
    group: "Industry & Ports",
    color: "#1E3A8A",
    badgeText: "⚓",
  },
  {
    id: "heritage_sites",
    label: "UNESCO & Heritage Sites",
    shortLabel: "Heritage",
    group: "Heritage",
    color: "#7A1F14",
    badgeText: "🏛",
  },
];

export const ALL_SST_CATEGORY_IDS: SstCategoryId[] = SST_CATEGORIES.map(
  (c) => c.id
);

export const SST_CATEGORY_MAP = new Map<SstCategoryId, SstCategoryMeta>(
  SST_CATEGORIES.map((c) => [c.id, c])
);

/**
 * Classifies live external metadata strings (from Wikidata, OpenStreetMap, or USGS)
 * into standardized SST geography/resource categories.
 */
export function classifyRawResource(rawText: string): SstCategoryId | null {
  const s = rawText.toLowerCase();

  if (/\b(gold|aurifer|kolar|hutti)\b/.test(s)) return "gold";
  if (/\b(silver|argent|zinc|lead|galena|zawar|agucha)\b/.test(s))
    return "silver_zinc";
  if (/\b(coal|lignite|anthracite|bituminous|coalfield|colliery)\b/.test(s))
    return "coal";
  if (/\b(diamond|ruby|emerald|sapphire|gemstone|jade)\b/.test(s))
    return "diamond_gems";
  if (/\b(uranium|thorium|nuclear|atomic|monazite)\b/.test(s))
    return "uranium_atomic";
  if (
    /\b(petroleum|crude oil|oil field|oilfield|oil_well|petroleum_well|natural gas|gas field|refinery)\b/.test(
      s
    )
  ) {
    return "oil_gas";
  }
  if (
    /\b(iron|hematite|magnetite|manganese|chromite|chromium|ferro)\b/.test(s)
  ) {
    return "iron_ore";
  }
  if (
    /\b(copper|bauxite|alumin|mica|lithium|tin|nickel|cobalt|graphite)\b/.test(
      s
    )
  ) {
    return "copper_bauxite";
  }
  if (/\b(hydro|hydel|dam|hydroelectric|barrage)\b/.test(s)) return "hydro_dam";
  if (/\b(solar|photovoltaic|wind farm|wind_turbine|wind power)\b/.test(s))
    return "solar_renewable";
  if (/\b(steel|ironworks|steelworks|steel_mill|smelter|aluminium plant)\b/.test(s))
    return "steel_industry";
  if (/\b(port|harbour|harbor|seaport)\b/.test(s)) return "ports_transport";
  if (/\b(world heritage|unesco)\b/.test(s)) return "heritage_sites";

  // Generic mineral fallback if tagged explicitly as mine/quarry with non-noise resource
  if (/\b(coal mine|surface mine|quarry)\b/.test(s)) return "coal";
  return null;
}
