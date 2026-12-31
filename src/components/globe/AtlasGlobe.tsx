"use client";

import maplibregl from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildGreatCircleArc } from "@/lib/geo/greatCircle";
import { computeEventVisibilityAndOpacity } from "@/lib/chronology/fade";
import type { EventCausalImpact } from "@/lib/graph/causalGraph";
import type {
  CausalLinkRecord,
  EraRecord,
  EventRecord,
  PersonRecord,
  ReadingLens,
} from "@/types/kalantra";
import type { DisplayToggles } from "@/store/useAtlasStore";

interface AtlasGlobeProps {
  events: EventRecord[];
  links: CausalLinkRecord[];
  persons: PersonRecord[];
  eras: EraRecord[];
  cursorYear: number;
  cursorMonth: number;
  readingLens: ReadingLens;
  selectedEventId: number | null;
  selectedLinkId: number | null;
  causalImpacts: Map<number, EventCausalImpact>;
  displayToggles: DisplayToggles;
  onSelectEvent: (id: number) => void;
  onSelectLink: (id: number) => void;
}

function buildGraticuleGeoJson() {
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  for (let lat = -75; lat <= 75; lat += 15) {
    const coords: [number, number][] = [];
    for (let lng = -180; lng <= 180; lng += 10) {
      coords.push([lng, lat]);
    }
    features.push({
      type: "Feature",
      properties: { kind: lat === 0 ? "equator" : "parallel" },
      geometry: { type: "LineString", coordinates: coords },
    });
  }
  for (let lng = -180; lng < 180; lng += 15) {
    const coords: [number, number][] = [];
    for (let lat = -85; lat <= 85; lat += 5) {
      coords.push([lng, lat]);
    }
    features.push({
      type: "Feature",
      properties: { kind: lng === 0 ? "prime" : "meridian" },
      geometry: { type: "LineString", coordinates: coords },
    });
  }
  return { type: "FeatureCollection" as const, features };
}

export function AtlasGlobe({
  events,
  links,
  persons,
  eras,
  cursorYear,
  cursorMonth,
  readingLens,
  selectedEventId,
  selectedLinkId,
  causalImpacts,
  displayToggles,
  onSelectEvent,
  onSelectLink,
}: AtlasGlobeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const onSelectEventRef = useRef(onSelectEvent);
  const onSelectLinkRef = useRef(onSelectLink);
  onSelectEventRef.current = onSelectEvent;
  onSelectLinkRef.current = onSelectLink;

  const activeFocusIds = useMemo(() => {
    const focus = new Set<number>();
    if (selectedEventId != null) {
      focus.add(selectedEventId);
      for (const l of links) {
        if (l.causeId === selectedEventId) focus.add(l.effectId);
        if (l.effectId === selectedEventId) focus.add(l.causeId);
      }
    }
    return focus;
  }, [selectedEventId, links]);

  const visibleEventsGeoJson = useMemo(() => {
    const eraFadeMap = new Map(eras.map((e) => [e.id, e.fadeWindowYears]));
    const features: GeoJSON.Feature<GeoJSON.Point>[] = [];

    if (!displayToggles.events) {
      return { type: "FeatureCollection" as const, features };
    }

    for (const ev of events) {
      if (displayToggles.contestedOnly && !ev.isContested) continue;
      const fadeWin = eraFadeMap.get(ev.eraId) ?? 100;
      const { visible, opacity } = computeEventVisibilityAndOpacity(
        ev,
        { year: cursorYear, month: cursorMonth },
        fadeWin,
        readingLens,
        activeFocusIds
      );
      if (!visible) continue;

      const impact = causalImpacts.get(ev.id)?.status ?? "normal";
      features.push({
        type: "Feature",
        id: ev.id,
        properties: {
          id: ev.id,
          title: ev.title,
          opacity: impact === "removed" ? 0.25 : opacity,
          isContested: ev.isContested ? 1 : 0,
          isSelected: ev.id === selectedEventId ? 1 : 0,
          impact,
        },
        geometry: {
          type: "Point",
          coordinates: [ev.longitude, ev.latitude],
        },
      });
    }

    return { type: "FeatureCollection" as const, features };
  }, [
    events,
    eras,
    cursorYear,
    cursorMonth,
    readingLens,
    activeFocusIds,
    causalImpacts,
    selectedEventId,
    displayToggles.events,
    displayToggles.contestedOnly,
  ]);

  const linksGeoJson = useMemo(() => {
    const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
    if (!displayToggles.causalArcs) {
      return { type: "FeatureCollection" as const, features };
    }

    const visibleMap = new Map<number, EventRecord>();
    const visibleIds = new Set(
      visibleEventsGeoJson.features.map((f) => Number(f.properties?.id))
    );
    for (const ev of events) {
      if (visibleIds.has(ev.id)) visibleMap.set(ev.id, ev);
    }

    for (const link of links) {
      const cause = visibleMap.get(link.causeId);
      const effect = visibleMap.get(link.effectId);
      if (!cause || !effect) continue;

      const arcCoords = buildGreatCircleArc(
        [cause.longitude, cause.latitude],
        [effect.longitude, effect.latitude],
        28
      );
      features.push({
        type: "Feature",
        id: link.id,
        properties: {
          id: link.id,
          isPerspectiveFork: link.perspectiveId != null ? 1 : 0,
          isSelected: link.id === selectedLinkId ? 1 : 0,
          strength: link.strength,
        },
        geometry: {
          type: "LineString",
          coordinates: arcCoords,
        },
      });
    }

    return { type: "FeatureCollection" as const, features };
  }, [
    links,
    events,
    visibleEventsGeoJson,
    selectedLinkId,
    displayToggles.causalArcs,
  ]);

  const personsGeoJson = useMemo(() => {
    const features: GeoJSON.Feature<GeoJSON.Point>[] = [];
    if (!displayToggles.persons) {
      return { type: "FeatureCollection" as const, features };
    }
    for (const p of persons) {
      if (p.longitude == null || p.latitude == null) continue;
      if (p.birthYear != null && p.birthYear > cursorYear) continue;
      features.push({
        type: "Feature",
        properties: { id: p.id, name: p.name },
        geometry: { type: "Point", coordinates: [p.longitude, p.latitude] },
      });
    }
    return { type: "FeatureCollection" as const, features };
  }, [persons, cursorYear, displayToggles.persons]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      center: [79.0, 21.5],
      zoom: 2.35,
      attributionControl: false,
      style: {
        version: 8,
        projection: { type: "globe" },
        sky: {
          "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.75, 5, 0],
        },
        sources: {
          graticule: {
            type: "geojson",
            data: buildGraticuleGeoJson(),
          },
          "kalantra-links": {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          },
          "kalantra-events": {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
            cluster: true,
            clusterMaxZoom: 6,
            clusterRadius: 42,
          },
          "kalantra-persons": {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          },
        },
        layers: [
          {
            id: "atlas-ocean-bg",
            type: "background",
            paint: {
              "background-color": "#2F6F8F",
            },
          },
          {
            id: "atlas-graticule",
            type: "line",
            source: "graticule",
            paint: {
              "line-color": "rgba(251, 245, 232, 0.24)",
              "line-width": ["case", ["==", ["get", "kind"], "equator"], 1.3, 0.7],
            },
          },
          {
            id: "causal-arcs-base",
            type: "line",
            source: "kalantra-links",
            filter: ["==", ["get", "isPerspectiveFork"], 0],
            paint: {
              "line-color": [
                "case",
                ["==", ["get", "isSelected"], 1],
                "#FBF5E8",
                "#7A1F14",
              ],
              "line-width": ["case", ["==", ["get", "isSelected"], 1], 3.5, 2.2],
              "line-opacity": 0.9,
            },
          },
          {
            id: "causal-arcs-perspective",
            type: "line",
            source: "kalantra-links",
            filter: ["==", ["get", "isPerspectiveFork"], 1],
            paint: {
              "line-color": "#F3E2BD",
              "line-width": 2.4,
              "line-dasharray": [2, 2],
              "line-opacity": 0.95,
            },
          },
          {
            id: "event-clusters",
            type: "circle",
            source: "kalantra-events",
            filter: ["has", "point_count"],
            paint: {
              "circle-color": "#7A1F14",
              "circle-radius": ["step", ["get", "point_count"], 16, 6, 20, 15, 24],
              "circle-stroke-width": 2,
              "circle-stroke-color": "#FBF5E8",
            },
          },
          {
            id: "event-cluster-count",
            type: "symbol",
            source: "kalantra-events",
            filter: ["has", "point_count"],
            layout: {
              "text-field": "{point_count_abbreviated}",
              "text-size": 12,
            },
            paint: {
              "text-color": "#FBF5E8",
            },
          },
          {
            id: "event-contested-ring",
            type: "circle",
            source: "kalantra-events",
            filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "isContested"], 1]],
            paint: {
              "circle-radius": 13,
              "circle-color": "transparent",
              "circle-stroke-width": 2,
              "circle-stroke-color": "#F3E2BD",
              "circle-opacity": ["get", "opacity"],
            },
          },
          {
            id: "event-markers",
            type: "circle",
            source: "kalantra-events",
            filter: ["!", ["has", "point_count"]],
            paint: {
              "circle-radius": ["case", ["==", ["get", "isSelected"], 1], 10, 7.5],
              "circle-color": [
                "case",
                ["==", ["get", "impact"], "no_recorded_support"],
                "#6E5846",
                ["==", ["get", "impact"], "weakened"],
                "#A47528",
                ["==", ["get", "isSelected"], 1],
                "#FBF5E8",
                "#7A1F14",
              ],
              "circle-stroke-width": 2,
              "circle-stroke-color": [
                "case",
                ["==", ["get", "isSelected"], 1],
                "#7A1F14",
                "#FBF5E8",
              ],
              "circle-opacity": ["get", "opacity"],
              "circle-stroke-opacity": ["get", "opacity"],
            },
          },
          {
            id: "event-labels",
            type: "symbol",
            source: "kalantra-events",
            filter: ["!", ["has", "point_count"]],
            layout: {
              "text-field": ["get", "title"],
              "text-size": 11,
              "text-offset": [0, 1.35],
              "text-anchor": "top",
              "text-max-width": 12,
            },
            paint: {
              "text-color": "#FBF5E8",
              "text-halo-color": "#3B2A1E",
              "text-halo-width": 1.2,
              "text-opacity": ["get", "opacity"],
            },
          },
          {
            id: "person-markers",
            type: "circle",
            source: "kalantra-persons",
            paint: {
              "circle-radius": 5,
              "circle-color": "#DCEBC4",
              "circle-stroke-width": 1.5,
              "circle-stroke-color": "#3B2A1E",
            },
          },
        ],
      },
    });

    map.on("load", () => {
      map.setProjection({ type: "globe" });
      setMapReady(true);
    });

    map.on("click", "event-clusters", async (e) => {
      const feature = e.features?.[0];
      const clusterId = feature?.properties?.cluster_id;
      const src = map.getSource("kalantra-events") as maplibregl.GeoJSONSource | undefined;
      if (!src || clusterId == null) return;
      const zoom = await src.getClusterExpansionZoom(clusterId);
      const geom = feature?.geometry as GeoJSON.Point | undefined;
      if (geom) {
        map.easeTo({ center: geom.coordinates as [number, number], zoom });
      }
    });

    map.on("click", "event-markers", (e) => {
      const id = Number(e.features?.[0]?.properties?.id);
      if (Number.isFinite(id)) onSelectEventRef.current(id);
    });

    map.on("click", "causal-arcs-base", (e) => {
      const id = Number(e.features?.[0]?.properties?.id);
      if (Number.isFinite(id)) onSelectLinkRef.current(id);
    });

    map.on("click", "causal-arcs-perspective", (e) => {
      const id = Number(e.features?.[0]?.properties?.id);
      if (Number.isFinite(id)) onSelectLinkRef.current(id);
    });

    for (const layer of ["event-markers", "event-clusters", "causal-arcs-base", "causal-arcs-perspective"]) {
      map.on("mouseenter", layer, () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", layer, () => {
        map.getCanvas().style.cursor = "";
      });
    }

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const evSource = map.getSource("kalantra-events") as maplibregl.GeoJSONSource | undefined;
    const linkSource = map.getSource("kalantra-links") as maplibregl.GeoJSONSource | undefined;
    const personSource = map.getSource("kalantra-persons") as maplibregl.GeoJSONSource | undefined;

    evSource?.setData(visibleEventsGeoJson);
    linkSource?.setData(linksGeoJson);
    personSource?.setData(personsGeoJson);
  }, [mapReady, visibleEventsGeoJson, linksGeoJson, personsGeoJson]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || selectedEventId == null) return;
    const target = events.find((e) => e.id === selectedEventId);
    if (target) {
      map.flyTo({
        center: [target.longitude, target.latitude],
        zoom: Math.max(map.getZoom(), 3.6),
        duration: 850,
      });
    }
  }, [mapReady, selectedEventId, events]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-full sm:rounded-none">
      <div
        ref={containerRef}
        aria-label="Kalantra interactive historical 3D globe"
        className="h-full w-full"
      />
      <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-panel/90 px-3 py-1 text-[11px] text-ink-muted border border-atlas-border">
        MapLibre 3D Globe · Ready for Survey of India compliant boundary GeoJSON / PMTiles
      </div>
    </div>
  );
}
