import { promises as fs } from "fs";
import path from "path";
import { classifyRawResource } from "@/lib/scrapers/sstCategories";
import type {
  ResourcesApiResponse,
  ResourceSourceRef,
  ScrapedResourceRecord,
  SstCategoryId,
} from "@/types/resources";

const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12-hour fresh scrape cache
const memoryCache = new Map<string, ResourcesApiResponse>();

function parseWktPoint(wkt: string): { lat: number; lng: number } | null {
  const m = wkt.match(/Point\(\s*([-+]?\d+(?:\.\d+)?)\s+([-+]?\d+(?:\.\d+)?)\s*\)/i);
  if (!m) return null;
  const lng = Number(m[1]);
  const lat = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isInsideIndiaApproxBbox(lat: number, lng: number): boolean {
  return lat >= 6.4 && lat <= 37.3 && lng >= 68.0 && lng <= 97.5;
}

interface WikidataBinding {
  item?: { value: string };
  itemLabel?: { value: string };
  desc?: { value: string };
  coord?: { value: string };
  clsLabel?: { value: string };
  prodLabel?: { value: string };
  stateLabel?: { value: string };
  operatorLabel?: { value: string };
  modified?: { value: string };
  article?: { value: string };
}

async function fetchWikidataQuery(
  sparql: string,
  countryCode: string,
  fetchedAt: string
): Promise<ScrapedResourceRecord[]> {
  const res = await fetch(
    `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`,
    {
      headers: {
        Accept: "application/sparql-results+json",
        "User-Agent": "KalantraAtlas/0.1 (https://github.com/kalantra)",
      },
      signal: AbortSignal.timeout(15000),
    }
  );
  if (!res.ok) {
    throw new Error(`Wikidata HTTP ${res.status}`);
  }
  const json = (await res.json()) as {
    results?: { bindings?: WikidataBinding[] };
  };
  const bindings = json.results?.bindings ?? [];
  const byQid = new Map<string, ScrapedResourceRecord>();

  for (const row of bindings) {
    const uri = row.item?.value ?? "";
    const qid = uri.split("/").pop() ?? "";
    const name = row.itemLabel?.value?.trim() ?? "";
    if (!qid || !name || /^Q\d+$/.test(name)) continue;

    const coords = row.coord?.value ? parseWktPoint(row.coord.value) : null;
    if (!coords) continue;

    const rawSignals = [
      name,
      row.desc?.value ?? "",
      row.clsLabel?.value ?? "",
      row.prodLabel?.value ?? "",
    ].join(" ");
    const category = classifyRawResource(rawSignals);
    if (!category) continue;

    const prod = row.prodLabel?.value?.trim();
    const sources: ResourceSourceRef[] = [
      {
        provider: "wikidata",
        label: `Wikidata (${qid})`,
        url: uri,
        recordId: qid,
        lastModifiedAt: row.modified?.value ?? null,
        retrievedAt: fetchedAt,
      },
    ];
    if (row.article?.value) {
      sources.push({
        provider: "wikipedia",
        label: "Wikipedia Reference",
        url: row.article.value,
        recordId: qid,
        retrievedAt: fetchedAt,
      });
    }

    const existing = byQid.get(qid);
    if (existing) {
      if (prod && !existing.commodities.includes(prod)) {
        existing.commodities.push(prod);
      }
      continue;
    }

    byQid.set(qid, {
      id: `wd-${qid}`,
      name,
      category,
      commodities: prod ? [prod] : [category.replace("_", " ")],
      latitude: Number(coords.lat.toFixed(5)),
      longitude: Number(coords.lng.toFixed(5)),
      stateOrRegion: row.stateLabel?.value ?? null,
      countryCode,
      operator: row.operatorLabel?.value ?? null,
      description: row.desc?.value ?? null,
      dataYear: 2026,
      lastModifiedAt: row.modified?.value ?? null,
      fetchedAt,
      sources,
    });
  }

  return [...byQid.values()];
}

export async function scrapeWikidataResources(
  countryCode: string,
  fetchedAt: string
): Promise<ScrapedResourceRecord[]> {
  const countryFilter = countryCode === "IN" ? "wdt:P17 wd:Q668 ;" : "";
  const limitClause = countryCode === "IN" ? "LIMIT 260" : "LIMIT 180";

  // Query 1: Mines & Mineral Deposits (coal, gold, silver, iron, copper, bauxite, diamond, uranium, oil)
  const mineralsSparql = `SELECT ?item ?itemLabel ?desc ?coord ?clsLabel ?prodLabel ?stateLabel ?operatorLabel ?modified ?article WHERE {
    ?item ${countryFilter}
          wdt:P625 ?coord .
    {
      ?item wdt:P31 ?cls .
      VALUES ?cls {
        wd:Q655311 wd:Q1068184 wd:Q638022 wd:Q1649292 wd:Q5270778 wd:Q820477 wd:Q774067 wd:Q1663450
      }
    } UNION {
      ?item wdt:P1056 ?prod .
      VALUES ?prod {
        wd:Q24489 wd:Q897 wd:Q1090 wd:Q191552 wd:Q753 wd:Q102078 wd:Q5283 wd:Q1098 wd:Q22656 wd:Q40858 wd:Q11427
      }
    }
    OPTIONAL { ?item wdt:P31 ?cls . }
    OPTIONAL { ?item wdt:P1056 ?prod . }
    OPTIONAL { ?item wdt:P131 ?state . }
    OPTIONAL { ?item wdt:P137 ?operator . }
    OPTIONAL { ?item schema:dateModified ?modified . }
    OPTIONAL { ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> . }
    OPTIONAL { ?item schema:description ?desc . FILTER(LANG(?desc) = "en") }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
  } ${limitClause}`;

  // Query 2: Energy, Heavy Industry, Major Ports & Heritage Sites
  const infraSparql = `SELECT ?item ?itemLabel ?desc ?coord ?clsLabel ?stateLabel ?operatorLabel ?modified ?article WHERE {
    ?item ${countryFilter}
          wdt:P625 ?coord ;
          wdt:P31 ?cls .
    VALUES ?cls {
      wd:Q15911738 wd:Q134447 wd:Q2298412 wd:Q1003207 wd:Q15634388 wd:Q44782 wd:Q9259
    }
    OPTIONAL { ?item wdt:P131 ?state . }
    OPTIONAL { ?item wdt:P137 ?operator . }
    OPTIONAL { ?item schema:dateModified ?modified . }
    OPTIONAL { ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> . }
    OPTIONAL { ?item schema:description ?desc . FILTER(LANG(?desc) = "en") }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
  } ${limitClause}`;

  const [minerals, infra] = await Promise.all([
    fetchWikidataQuery(mineralsSparql, countryCode, fetchedAt),
    fetchWikidataQuery(infraSparql, countryCode, fetchedAt),
  ]);

  return [...minerals, ...infra];
}

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  timestamp?: string;
  tags?: Record<string, string>;
}

export async function scrapeOverpassResources(
  countryCode: string,
  fetchedAt: string
): Promise<ScrapedResourceRecord[]> {
  const areaSelector =
    countryCode === "IN"
      ? '(6.5,68.0,37.2,97.5)'
      : '(-55.0,-165.0,72.0,175.0)';

  const ovQuery = `[out:json][timeout:18];(
    nwr["resource"~"coal|gold|silver|iron_ore|copper|bauxite|diamond|uranium|zinc|manganese|mica|lithium|chromite|petroleum|gas",i]${areaSelector};
    nwr["man_made"="mine"]${areaSelector};
    nwr["man_made"="petroleum_well"]${areaSelector};
    nwr["industrial"="steel_mill"]${areaSelector};
    nwr["power"="plant"]["plant:source"~"hydro|nuclear|solar|wind",i]${areaSelector};
  );out center tags meta 220;`;

  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "KalantraAtlas/0.1 (https://github.com/kalantra)",
    },
    body: `data=${encodeURIComponent(ovQuery)}`,
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`Overpass HTTP ${res.status}`);
  }
  const data = (await res.json()) as { elements?: OverpassElement[] };
  const elements = data.elements ?? [];
  const results: ScrapedResourceRecord[] = [];

  for (const el of elements) {
    const tags = el.tags ?? {};
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (lat == null || lng == null) continue;
    if (countryCode === "IN" && !isInsideIndiaApproxBbox(lat, lng)) continue;

    const rawSignal = [
      tags.name ?? "",
      tags.resource ?? "",
      tags["plant:source"] ?? "",
      tags.industrial ?? "",
      tags.man_made ?? "",
      tags.description ?? "",
    ].join(" ");
    const category = classifyRawResource(rawSignal);
    if (!category) continue;

    const displayName =
      tags.name?.trim() ||
      tags["name:en"]?.trim() ||
      `${(tags.resource ?? tags["plant:source"] ?? category).replace(/_/g, " ")} Site #${el.id}`;

    const sources: ResourceSourceRef[] = [
      {
        provider: "openstreetmap",
        label: `OpenStreetMap (${el.type}/${el.id})`,
        url: `https://www.openstreetmap.org/${el.type}/${el.id}`,
        recordId: `${el.type}/${el.id}`,
        lastModifiedAt: el.timestamp ?? null,
        retrievedAt: fetchedAt,
      },
    ];
    if (tags.wikidata) {
      sources.push({
        provider: "wikidata",
        label: `Wikidata (${tags.wikidata})`,
        url: `https://www.wikidata.org/wiki/${tags.wikidata}`,
        recordId: tags.wikidata,
        retrievedAt: fetchedAt,
      });
    }
    if (tags.source && /^https?:\/\//i.test(tags.source)) {
      sources.push({
        provider: "official_ref",
        label: "Primary Source Tag",
        url: tags.source,
        recordId: `${el.id}-ref`,
        retrievedAt: fetchedAt,
      });
    }

    const commodities = (tags.resource ?? tags["plant:source"] ?? category)
      .split(/[;,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    results.push({
      id: `osm-${el.type}-${el.id}`,
      name: displayName,
      category,
      commodities,
      latitude: Number(lat.toFixed(5)),
      longitude: Number(lng.toFixed(5)),
      stateOrRegion: tags["addr:state"] ?? tags["is_in:state"] ?? null,
      countryCode,
      operator: tags.operator ?? null,
      outputOrCapacity: tags["plant:output:electricity"] ?? null,
      description: tags.description ?? null,
      dataYear: 2026,
      lastModifiedAt: el.timestamp ?? null,
      fetchedAt,
      sources,
    });
  }

  return results;
}

export async function scrapeUsgsMrdsResources(
  countryCode: string,
  fetchedAt: string
): Promise<ScrapedResourceRecord[]> {
  if (countryCode !== "IN") return [];
  const url =
    "https://mrdata.usgs.gov/services/mrds?service=WFS&version=1.0.0&request=GetFeature&typeName=mrds&outputFormat=application/json&maxFeatures=100&CQL_FILTER=country%3D'India'";
  const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!res.ok) throw new Error(`USGS HTTP ${res.status}`);
  const geo = (await res.json()) as GeoJSON.FeatureCollection;
  const out: ScrapedResourceRecord[] = [];

  for (const feat of geo.features ?? []) {
    if (feat.geometry?.type !== "Point") continue;
    const [lng, lat] = feat.geometry.coordinates;
    if (lat == null || lng == null) continue;
    const props = (feat.properties ?? {}) as Record<string, unknown>;
    const name = String(props.site_name ?? props.dep_id ?? "").trim();
    const commod = String(props.commod1 ?? props.commodity ?? "").trim();
    const cat = classifyRawResource(`${name} ${commod}`);
    if (!name || !cat) continue;
    const depId = String(props.dep_id ?? feat.id ?? out.length);

    out.push({
      id: `usgs-${depId}`,
      name,
      category: cat,
      commodities: commod ? [commod] : [cat],
      latitude: Number(lat.toFixed(5)),
      longitude: Number(lng.toFixed(5)),
      stateOrRegion: props.state ? String(props.state) : null,
      countryCode: "IN",
      dataYear: 2026,
      fetchedAt,
      sources: [
        {
          provider: "usgs",
          label: `USGS MRDS (${depId})`,
          url: `https://mrdata.usgs.gov/mrds/show-mrds.php?dep_id=${encodeURIComponent(depId)}`,
          recordId: depId,
          retrievedAt: fetchedAt,
        },
      ],
    });
  }
  return out;
}

/**
 * Deduplicates matching resources scraped from multiple independent providers
 * (merging their verifiable source citations so corroborating records retain all proof).
 */
export function mergeScrapedResources(
  lists: ScrapedResourceRecord[][]
): ScrapedResourceRecord[] {
  const merged: ScrapedResourceRecord[] = [];

  for (const group of lists) {
    for (const item of group) {
      const normalizedName = item.name.toLowerCase().replace(/[^a-z0-9]/g, "");
      const duplicate = merged.find((existing) => {
        if (existing.category !== item.category) return false;
        const dist = haversineKm(
          existing.latitude,
          existing.longitude,
          item.latitude,
          item.longitude
        );
        if (dist > 3) return false;
        const existingNorm = existing.name
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");
        return (
          existingNorm === normalizedName ||
          existingNorm.includes(normalizedName) ||
          normalizedName.includes(existingNorm)
        );
      });

      if (duplicate) {
        for (const src of item.sources) {
          if (!duplicate.sources.some((s) => s.url === src.url)) {
            duplicate.sources.push(src);
          }
        }
        if (!duplicate.operator && item.operator) duplicate.operator = item.operator;
        if (!duplicate.outputOrCapacity && item.outputOrCapacity) {
          duplicate.outputOrCapacity = item.outputOrCapacity;
        }
        if (!duplicate.stateOrRegion && item.stateOrRegion) {
          duplicate.stateOrRegion = item.stateOrRegion;
        }
      } else {
        merged.push({ ...item, sources: [...item.sources] });
      }
    }
  }

  return merged;
}

function getCacheFilePath(countryCode: string): string {
  return path.join(
    process.cwd(),
    ".cache",
    `kalantra-resources-2026-${countryCode.toLowerCase()}.json`
  );
}

async function readDiskCache(
  countryCode: string
): Promise<ResourcesApiResponse | null> {
  try {
    const file = getCacheFilePath(countryCode);
    const stat = await fs.stat(file);
    if (Date.now() - stat.mtimeMs > CACHE_TTL_MS) return null;
    const raw = await fs.readFile(file, "utf8");
    const parsed = JSON.parse(raw) as ResourcesApiResponse;
    return { ...parsed, fromCache: true };
  } catch {
    return null;
  }
}

async function writeDiskCache(
  countryCode: string,
  data: ResourcesApiResponse
): Promise<void> {
  try {
    const file = getCacheFilePath(countryCode);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(data), "utf8");
  } catch {
    // Non-fatal in read-only serverless environments
  }
}

export async function getLive2026Resources(
  countryCode = "IN",
  forceRefresh = false
): Promise<ResourcesApiResponse> {
  const code = countryCode.toUpperCase();

  if (!forceRefresh) {
    const mem = memoryCache.get(code);
    if (mem && Date.now() - Date.parse(mem.fetchedAt) < CACHE_TTL_MS) {
      return { ...mem, fromCache: true };
    }
    const disk = await readDiskCache(code);
    if (disk) {
      memoryCache.set(code, disk);
      return disk;
    }
  }

  const fetchedAt = new Date().toISOString();
  const warnings: string[] = [];

  const [wdRes, ovRes, usgsRes] = await Promise.allSettled([
    scrapeWikidataResources(code, fetchedAt),
    scrapeOverpassResources(code, fetchedAt),
    scrapeUsgsMrdsResources(code, fetchedAt),
  ]);

  const wdList = wdRes.status === "fulfilled" ? wdRes.value : [];
  const ovList = ovRes.status === "fulfilled" ? ovRes.value : [];
  const usgsList = usgsRes.status === "fulfilled" ? usgsRes.value : [];

  if (wdRes.status === "rejected") {
    warnings.push(`Wikidata live scrape unavailable: ${String(wdRes.reason)}`);
  }
  if (ovRes.status === "rejected") {
    warnings.push(`OpenStreetMap Overpass unavailable: ${String(ovRes.reason)}`);
  }
  if (usgsRes.status === "rejected") {
    warnings.push(`USGS MRDS timeout/unavailable: ${String(usgsRes.reason)}`);
  }

  const resources = mergeScrapedResources([wdList, ovList, usgsList]);

  const payload: ResourcesApiResponse = {
    dataYear: 2026,
    countryCode: code,
    fetchedAt,
    fromCache: false,
    sourceCounts: {
      wikidata: wdList.length,
      openstreetmap: ovList.length,
      usgs: usgsList.length,
    },
    warnings,
    resources,
  };

  if (resources.length > 0) {
    memoryCache.set(code, payload);
    await writeDiskCache(code, payload);
  }

  return payload;
}
