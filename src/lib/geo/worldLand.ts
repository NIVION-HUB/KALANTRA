import { feature, neighbors } from "topojson-client";
import type { GeometryCollection, GeometryObject, Topology } from "topojson-specification";
import countries50m from "world-atlas/countries-50m.json";
import land50m from "world-atlas/land-50m.json";

const ATLAS_COUNTRY_PALETTE = [
  "#E5A95C", // Warm Saffron / Amber (India primary)
  "#B7D39C", // Sage Meadow
  "#D9B6C4", // Muted Rose
  "#A9C6D9", // Pale Slate Blue
  "#E8D49A", // Wheat Gold
  "#C7BED8", // Dusty Lavender
  "#C9D9A7", // Olive Mist
  "#DFAD8C", // Terracotta Clay
  "#A9D2C4", // Seafoam Mint
  "#D9C3A3", // Warm Sand
  "#D0A3A8", // Antique Coral
  "#B5C9B6", // Lichen Green
] as const;

let cachedLandGeoJson: GeoJSON.FeatureCollection | null = null;
let cachedCountriesAtlas: {
  countries: GeoJSON.FeatureCollection;
  labels: GeoJSON.FeatureCollection;
} | null = null;

/**
 * Decodes Natural Earth 1:50m physical landmasses (coastlines only, no disputed
 * political border strokes) as an instant offline-capable globe base layer.
 */
export function getWorldLandGeoJson(): GeoJSON.FeatureCollection {
  if (cachedLandGeoJson) return cachedLandGeoJson;
  const topology = land50m as unknown as Topology<{
    land: GeometryCollection;
  }>;
  const converted = feature(topology, topology.objects.land);
  const result: GeoJSON.FeatureCollection =
    "features" in converted
      ? converted
      : { type: "FeatureCollection", features: [converted] };
  cachedLandGeoJson = result;
  return result;
}

function getLargestPolygonCenterAndArea(geometry: GeoJSON.Geometry): {
  center: [number, number];
  areaScore: number;
} {
  let rings: number[][][] = [];
  if (geometry.type === "Polygon") {
    rings = [geometry.coordinates[0] ?? []];
  } else if (geometry.type === "MultiPolygon") {
    rings = geometry.coordinates
      .map((poly) => poly[0] ?? [])
      .filter((ring) => ring.length > 0);
  }

  let bestRing: number[][] = [];
  let bestScore = -1;
  let bestCenter: [number, number] = [0, 0];

  for (const ring of rings) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let sumX = 0;
    let sumY = 0;

    for (const pt of ring) {
      const x = pt[0] ?? 0;
      const y = pt[1] ?? 0;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      sumX += x;
      sumY += y;
    }

    const spanX = maxX - minX;
    // Skip antimeridian-wrapping artifact rings when scoring center
    const score = spanX > 180 ? 0.01 : spanX * (maxY - minY);
    if (score > bestScore && ring.length > 0) {
      bestScore = score;
      bestRing = ring;
      bestCenter = [
        Number((sumX / bestRing.length).toFixed(4)),
        Number((sumY / bestRing.length).toFixed(4)),
      ];
    }
  }

  return { center: bestCenter, areaScore: Math.max(0, bestScore) };
}

/**
 * Decodes countries from Natural Earth 1:50m TopoJSON and assigns each country
 * an individual cartographic color via adjacency graph coloring so bordering
 * countries never share the same hue.
 */
export function getColoredCountriesAtlasData(): {
  countries: GeoJSON.FeatureCollection;
  labels: GeoJSON.FeatureCollection;
} {
  if (cachedCountriesAtlas) return cachedCountriesAtlas;

  const topology = countries50m as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;

  const geometries = topology.objects.countries.geometries as GeometryObject<{
    name?: string;
  }>[];
  const adjacency = neighbors(geometries);
  const featureCollection = feature(topology, topology.objects.countries);

  // Assign India ('356') palette index 0, then Welsh-Powell order by neighbor degree
  const assigned = new Array<number>(geometries.length).fill(-1);
  const indiaIdx = geometries.findIndex((g) => String(g.id) === "356");
  if (indiaIdx !== -1) {
    assigned[indiaIdx] = 0;
  }

  const order = geometries
    .map((_, idx) => ({ idx, deg: adjacency[idx]?.length ?? 0 }))
    .sort((a, b) => b.deg - a.deg)
    .map((item) => item.idx);

  for (const idx of order) {
    if (assigned[idx] !== -1) continue;
    const neighborColors = new Set<number>();
    for (const nIdx of adjacency[idx] ?? []) {
      const c = assigned[nIdx];
      if (c != null && c !== -1) neighborColors.add(c);
    }

    // Offset preferred start index deterministically for visual variety
    const offset = (idx * 5) % ATLAS_COUNTRY_PALETTE.length;
    let chosen = 0;
    for (let step = 0; step < ATLAS_COUNTRY_PALETTE.length; step++) {
      const candidate = (offset + step) % ATLAS_COUNTRY_PALETTE.length;
      if (!neighborColors.has(candidate)) {
        chosen = candidate;
        break;
      }
    }
    assigned[idx] = chosen;
  }

  const labelFeatures: GeoJSON.Feature<GeoJSON.Point>[] = [];
  const coloredFeatures: GeoJSON.Feature[] = featureCollection.features.map(
    (feat, idx) => {
      const colorIdx = assigned[idx] ?? 0;
      const atlasColor = ATLAS_COUNTRY_PALETTE[colorIdx]!;
      const name = String(
        (feat.properties as { name?: string } | null)?.name ??
          `Country ${feat.id ?? idx}`
      );
      const { center, areaScore } = getLargestPolygonCenterAndArea(feat.geometry);
      const minLabelZoom =
        areaScore > 250 ? 1 : areaScore > 45 ? 2.2 : areaScore > 8 ? 3.3 : 4.6;

      if (name !== "Antarctica" && areaScore > 0.1) {
        labelFeatures.push({
          type: "Feature",
          properties: {
            id: feat.id ?? idx,
            name,
            minLabelZoom,
          },
          geometry: {
            type: "Point",
            coordinates: center,
          },
        });
      }

      return {
        ...feat,
        id: idx,
        properties: {
          ...(feat.properties ?? {}),
          isoNumeric: feat.id ?? null,
          name,
          atlasColor,
        },
      };
    }
  );

  cachedCountriesAtlas = {
    countries: {
      type: "FeatureCollection",
      features: coloredFeatures,
    },
    labels: {
      type: "FeatureCollection",
      features: labelFeatures,
    },
  };

  return cachedCountriesAtlas;
}
