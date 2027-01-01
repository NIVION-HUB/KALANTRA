"use client";

import {
  Compass,
  Globe2,
  Map as MapIcon,
  Mountain,
  Pause,
  Play,
  Rotate3d,
} from "lucide-react";
import maplibregl, { type StyleSpecification } from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  computeEventVisibilityAndOpacity,
  formatHistoricalDate,
} from "@/lib/chronology/fade";
import { buildGreatCircleArc } from "@/lib/geo/greatCircle";
import { registerResourceIcons } from "@/lib/geo/resourceIcons";
import {
  getColoredCountriesAtlasData,
  getWorldLandGeoJson,
} from "@/lib/geo/worldLand";
import { SST_CATEGORY_MAP } from "@/lib/scrapers/sstCategories";
import type { EventCausalImpact } from "@/lib/graph/causalGraph";
import {
  useAtlasStore,
  type BasemapMode,
  type DisplayToggles,
} from "@/store/useAtlasStore";
import type {
  CausalLinkRecord,
  EraRecord,
  EventRecord,
  PersonRecord,
  ReadingLens,
} from "@/types/kalantra";
import type { ScrapedResourceRecord } from "@/types/resources";

interface AtlasGlobeProps {
  events: EventRecord[];
  links: CausalLinkRecord[];
  persons: PersonRecord[];
  eras: EraRecord[];
  resources: ScrapedResourceRecord[];
  cursorYear: number;
  cursorMonth: number;
  readingLens: ReadingLens;
  selectedEventId: number | null;
  selectedLinkId: number | null;
  selectedResourceId: string | null;
  causalImpacts: Map<number, EventCausalImpact>;
  displayToggles: DisplayToggles;
  onSelectEvent: (id: number) => void;
  onSelectLink: (id: number) => void;
  onSelectResource: (id: string) => void;
}

const OPENFREEMAP_BRIGHT_STYLE_URL = "https://tiles.openfreemap.org/styles/bright";

function buildGraticuleGeoJson() {
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  for (let lat = -75; lat <= 75; lat += 15) {
    const coords: [number, number][] = [];
    for (let lng = -180; lng <= 180; lng += 10) coords.push([lng, lat]);
    features.push({
      type: "Feature",
      properties: { kind: lat === 0 ? "equator" : "parallel" },
      geometry: { type: "LineString", coordinates: coords },
    });
  }
  for (let lng = -180; lng < 180; lng += 15) {
    const coords: [number, number][] = [];
    for (let lat = -85; lat <= 85; lat += 5) coords.push([lng, lat]);
    features.push({
      type: "Feature",
      properties: { kind: lng === 0 ? "prime" : "meridian" },
      geometry: { type: "LineString", coordinates: coords },
    });
  }
  return { type: "FeatureCollection" as const, features };
}

function buildFlatSatelliteStyle(): StyleSpecification {
  return {
    version: 8,
    projection: { type: "mercator" },
    sources: {
      "flat-esri-satellite": {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: "Esri World Imagery",
      },
      "flat-esri-labels": {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        maxzoom: 19,
      },
      "flat-esri-roads": {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        maxzoom: 19,
      },
    },
    layers: [
      {
        id: "flat-sat-bg",
        type: "background",
        paint: { "background-color": "#0C2847" },
      },
      {
        id: "flat-sat-layer",
        type: "raster",
        source: "flat-esri-satellite",
      },
      {
        id: "flat-sat-roads",
        type: "raster",
        source: "flat-esri-roads",
      },
      {
        id: "flat-sat-labels",
        type: "raster",
        source: "flat-esri-labels",
      },
    ],
  };
}

function buildOsmFallbackStyle(): StyleSpecification {
  return {
    version: 8,
    projection: { type: "mercator" },
    sources: {
      "osm-standard": {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        maxzoom: 19,
        attribution: "© OpenStreetMap contributors",
      },
    },
    layers: [
      {
        id: "osm-standard-layer",
        type: "raster",
        source: "osm-standard",
      },
    ],
  };
}

function buildKalantraGlobeStyle(): StyleSpecification {
  const worldLand = getWorldLandGeoJson();
  const { countries: atlasCountries, labels: atlasCountryLabels } =
    getColoredCountriesAtlasData();

  return {
    version: 8,
    projection: { type: "globe" },
    sky: {
      "sky-color": "#1E4B7A",
      "horizon-color": "#8FC4EB",
      "fog-color": "#BBD6ED",
      "fog-ground-blend": 0.25,
      "horizon-fog-blend": 0.6,
      "sky-horizon-blend": 0.55,
      "atmosphere-blend": [
        "interpolate",
        ["linear"],
        ["zoom"],
        0,
        1,
        6,
        0.35,
        10,
        0,
      ],
    },
    light: {
      anchor: "map",
      position: [1.5, 110, 70],
      intensity: 0.45,
    },
    sources: {
      "world-land": {
        type: "geojson",
        data: worldLand,
      },
      "world-countries-atlas": {
        type: "geojson",
        data: atlasCountries,
      },
      "world-countries-labels": {
        type: "geojson",
        data: atlasCountryLabels,
      },
      graticule: {
        type: "geojson",
        data: buildGraticuleGeoJson(),
      },
      "esri-satellite": {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        maxzoom: 18,
      },
      "eox-sentinel": {
        type: "raster",
        tiles: [
          "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg",
        ],
        tileSize: 256,
        maxzoom: 14,
      },
      "terrain-dem": {
        type: "raster-dem",
        tiles: [
          "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
        ],
        tileSize: 256,
        encoding: "terrarium",
        maxzoom: 15,
      },
      "hillshade-dem": {
        type: "raster-dem",
        tiles: [
          "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
        ],
        tileSize: 256,
        encoding: "terrarium",
        maxzoom: 15,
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
        clusterRadius: 38,
      },
      "kalantra-persons": {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      },
    },
    terrain: {
      source: "terrain-dem",
      exaggeration: 1.45,
    },
    layers: [
      {
        id: "earth-ocean-bg",
        type: "background",
        paint: {
          "background-color": "#0C2847",
        },
      },
      {
        id: "earth-land-fallback",
        type: "fill",
        source: "world-land",
        paint: {
          "fill-color": "#395D42",
          "fill-outline-color": "#6D9372",
        },
      },
      {
        id: "earth-satellite-layer",
        type: "raster",
        source: "esri-satellite",
        layout: { visibility: "visible" },
        paint: {
          "raster-fade-duration": 250,
        },
      },
      {
        id: "earth-sentinel-layer",
        type: "raster",
        source: "eox-sentinel",
        layout: { visibility: "none" },
        paint: {
          "raster-fade-duration": 250,
        },
      },
      {
        id: "earth-atlas-countries",
        type: "fill",
        source: "world-countries-atlas",
        layout: { visibility: "none" },
        paint: {
          "fill-color": ["get", "atlasColor"],
          "fill-opacity": 0.94,
        },
      },
      {
        id: "earth-atlas-country-borders",
        type: "line",
        source: "world-countries-atlas",
        layout: { visibility: "none" },
        paint: {
          "line-color": "#4A3525",
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            1,
            0.7,
            4,
            1.2,
            8,
            1.8,
          ],
          "line-opacity": 0.85,
        },
      },
      {
        id: "earth-atlas-country-hover",
        type: "fill",
        source: "world-countries-atlas",
        layout: { visibility: "none" },
        filter: ["==", ["get", "name"], ""],
        paint: {
          "fill-color": "#FFF6DE",
          "fill-opacity": 0.25,
        },
      },
      {
        id: "earth-hillshade",
        type: "hillshade",
        source: "hillshade-dem",
        layout: { visibility: "none" },
        paint: {
          "hillshade-exaggeration": 0.3,
          "hillshade-shadow-color": "#3B2A1E",
          "hillshade-highlight-color": "#FFF6DE",
        },
      },
      {
        id: "earth-atlas-country-labels",
        type: "symbol",
        source: "world-countries-labels",
        layout: {
          visibility: "none",
          "text-field": ["get", "name"],
          "text-size": [
            "interpolate",
            ["linear"],
            ["zoom"],
            1.5,
            9.5,
            5,
            12.5,
          ],
          "text-allow-overlap": false,
          "text-padding": 4,
        },
        filter: [">=", ["zoom"], ["get", "minLabelZoom"]],
        paint: {
          "text-color": "#3B2A1E",
          "text-halo-color": "rgba(251, 245, 232, 0.92)",
          "text-halo-width": 1.3,
        },
      },
      {
        id: "earth-graticule",
        type: "line",
        source: "graticule",
        paint: {
          "line-color": "rgba(255, 255, 255, 0.12)",
          "line-width": ["case", ["==", ["get", "kind"], "equator"], 1.1, 0.6],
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
            "#FFF9E6",
            "#FF7B54",
          ],
          "line-width": ["case", ["==", ["get", "isSelected"], 1], 3.8, 2.5],
          "line-opacity": 0.92,
        },
      },
      {
        id: "causal-arcs-perspective",
        type: "line",
        source: "kalantra-links",
        filter: ["==", ["get", "isPerspectiveFork"], 1],
        paint: {
          "line-color": "#FFD166",
          "line-width": 2.6,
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
          "circle-color": "#8E2216",
          "circle-radius": ["step", ["get", "point_count"], 16, 6, 20, 15, 24],
          "circle-stroke-width": 2.2,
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
        filter: [
          "all",
          ["!", ["has", "point_count"]],
          ["==", ["get", "isContested"], 1],
        ],
        paint: {
          "circle-radius": 14,
          "circle-color": "transparent",
          "circle-stroke-width": 2.2,
          "circle-stroke-color": "#FFD166",
          "circle-opacity": ["get", "opacity"],
        },
      },
      {
        id: "event-markers",
        type: "circle",
        source: "kalantra-events",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-radius": ["case", ["==", ["get", "isSelected"], 1], 10.5, 7.5],
          "circle-color": [
            "case",
            ["==", ["get", "impact"], "no_recorded_support"],
            "#6E5846",
            ["==", ["get", "impact"], "weakened"],
            "#D49A3A",
            ["==", ["get", "isSelected"], 1],
            "#FFF8E8",
            "#A82717",
          ],
          "circle-stroke-width": 2.2,
          "circle-stroke-color": [
            "case",
            ["==", ["get", "isSelected"], 1],
            "#8E2216",
            "#FFF8E8",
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
          "text-size": 11.5,
          "text-offset": [0, 1.35],
          "text-anchor": "top",
          "text-max-width": 13,
        },
        paint: {
          "text-color": "#FFF9EB",
          "text-halo-color": "#111827",
          "text-halo-width": 1.4,
          "text-opacity": ["get", "opacity"],
        },
      },
      {
        id: "person-markers",
        type: "circle",
        source: "kalantra-persons",
        paint: {
          "circle-radius": 5.5,
          "circle-color": "#A7E3C6",
          "circle-stroke-width": 1.6,
          "circle-stroke-color": "#0F172A",
        },
      },
    ],
  };
}

class KalantraGlobeToggleControl implements maplibregl.IControl {
  private container: HTMLDivElement | null = null;
  private button: HTMLButtonElement | null = null;
  private onToggle: () => void;

  constructor(onToggle: () => void) {
    this.onToggle = onToggle;
  }

  onAdd(): HTMLElement {
    const container = document.createElement("div");
    container.className = "maplibregl-ctrl maplibregl-ctrl-group";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "maplibregl-ctrl-globe-enabled";
    btn.title = "Disable globe (switch to detailed 2D Map)";
    btn.setAttribute("aria-label", "Toggle between 3D Globe and detailed 2D Map");
    const span = document.createElement("span");
    span.className = "maplibregl-ctrl-icon";
    span.setAttribute("aria-hidden", "true");
    btn.appendChild(span);
    btn.addEventListener("click", () => this.onToggle());
    container.appendChild(btn);
    this.container = container;
    this.button = btn;
    return container;
  }

  setEnabled(enabled: boolean) {
    if (!this.button) return;
    this.button.className = enabled
      ? "maplibregl-ctrl-globe-enabled"
      : "maplibregl-ctrl-globe";
    this.button.title = enabled
      ? "Disable globe (switch to Google Maps style)"
      : "Enable 3D Globe (return to Kalantra)";
  }

  onRemove(): void {
    this.container?.remove();
    this.container = null;
    this.button = null;
  }
}

export function AtlasGlobe({
  events,
  links,
  persons,
  eras,
  resources,
  cursorYear,
  cursorMonth,
  readingLens,
  selectedEventId,
  selectedLinkId,
  selectedResourceId,
  causalImpacts,
  displayToggles,
  onSelectEvent,
  onSelectLink,
  onSelectResource,
}: AtlasGlobeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const globeCtrlRef = useRef<KalantraGlobeToggleControl | null>(null);
  const scaleCtrlRef = useRef<maplibregl.ScaleControl | null>(null);
  const geolocateCtrlRef = useRef<maplibregl.GeolocateControl | null>(null);
  const activeStyleModeRef = useRef<"globe" | "streets" | "satellite">("globe");

  const [styleEpoch, setStyleEpoch] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isTilted, setIsTilted] = useState(true);

  const {
    globeEnabled,
    flatMapLayer,
    basemapMode,
    terrain3D,
    showSstResources,
    selectedSstCategories,
    setGlobeEnabled,
    setFlatMapLayer,
    setBasemapMode,
    setTerrain3D,
  } = useAtlasStore();

  const onSelectEventRef = useRef(onSelectEvent);
  const onSelectLinkRef = useRef(onSelectLink);
  const onSelectResourceRef = useRef(onSelectResource);
  onSelectEventRef.current = onSelectEvent;
  onSelectLinkRef.current = onSelectLink;
  onSelectResourceRef.current = onSelectResource;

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

    if (!globeEnabled || !displayToggles.events) {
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
          dateLabel: formatHistoricalDate(
            ev.startYear,
            ev.startMonth,
            ev.circaMinYear,
            ev.circaMaxYear
          ),
          locationName: ev.locationName,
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
    globeEnabled,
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
    if (!globeEnabled || !displayToggles.causalArcs) {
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
        32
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
    globeEnabled,
    links,
    events,
    visibleEventsGeoJson,
    selectedLinkId,
    displayToggles.causalArcs,
  ]);

  const personsGeoJson = useMemo(() => {
    const features: GeoJSON.Feature<GeoJSON.Point>[] = [];
    if (!globeEnabled || !displayToggles.persons) {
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
  }, [globeEnabled, persons, cursorYear, displayToggles.persons]);

  const resourcesGeoJson = useMemo(() => {
    const features: GeoJSON.Feature<GeoJSON.Point>[] = [];
    if (!showSstResources || selectedSstCategories.length === 0) {
      return { type: "FeatureCollection" as const, features };
    }
    const allowed = new Set(selectedSstCategories);
    for (const r of resources) {
      if (!allowed.has(r.category)) continue;
      const meta = SST_CATEGORY_MAP.get(r.category);
      features.push({
        type: "Feature",
        properties: {
          id: r.id,
          name: r.name,
          category: r.category,
          categoryLabel: meta?.label ?? r.category,
          iconId: `sst-${r.category}`,
          commodities: r.commodities.join(", "),
          sourceCount: r.sources.length,
          dataYear: r.dataYear,
          isSelected: r.id === selectedResourceId ? 1 : 0,
        },
        geometry: {
          type: "Point",
          coordinates: [r.longitude, r.latitude],
        },
      });
    }
    return { type: "FeatureCollection" as const, features };
  }, [resources, showSstResources, selectedSstCategories, selectedResourceId]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      center: [78.96, 21.5],
      zoom: 2.65,
      pitch: 28,
      bearing: 0,
      maxPitch: 75,
      maxZoom: 20,
      attributionControl: false,
      style: buildKalantraGlobeStyle(),
    });

    map.addControl(
      new maplibregl.NavigationControl({
        showCompass: true,
        visualizePitch: true,
      }),
      "bottom-left"
    );

    const globeCtrl = new KalantraGlobeToggleControl(() => {
      const curr = useAtlasStore.getState().globeEnabled;
      useAtlasStore.getState().setGlobeEnabled(!curr);
    });
    globeCtrlRef.current = globeCtrl;
    map.addControl(globeCtrl, "bottom-left");

    const scaleCtrl = new maplibregl.ScaleControl({ unit: "metric" });
    scaleCtrlRef.current = scaleCtrl;
    const geolocateCtrl = new maplibregl.GeolocateControl({
      positionOptions: { enableHighAccuracy: true },
      trackUserLocation: true,
    });
    geolocateCtrlRef.current = geolocateCtrl;

    const hoverPopup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 14,
    });
    popupRef.current = hoverPopup;

    map.on("style.load", () => {
      if (activeStyleModeRef.current === "globe") {
        map.setProjection({ type: "globe" });
      } else {
        map.setProjection({ type: "mercator" });
      }
      registerResourceIcons(map);

      if (!map.getSource("kalantra-sst-resources")) {
        map.addSource("kalantra-sst-resources", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
      }
      if (!map.getLayer("sst-resource-symbols")) {
        map.addLayer({
          id: "sst-resource-symbols",
          type: "symbol",
          source: "kalantra-sst-resources",
          layout: {
            "icon-image": ["get", "iconId"],
            "icon-size": [
              "interpolate",
              ["linear"],
              ["zoom"],
              2,
              0.72,
              6,
              0.92,
              12,
              1.1,
            ],
            "icon-allow-overlap": true,
            "text-field": ["step", ["zoom"], "", 5.2, ["get", "name"]],
            "text-size": 11,
            "text-offset": [0, 1.5],
            "text-anchor": "top",
            "text-max-width": 12,
          },
          paint: {
            "text-color":
              activeStyleModeRef.current === "streets" ? "#1E293B" : "#FFFBEB",
            "text-halo-color":
              activeStyleModeRef.current === "streets"
                ? "rgba(255,255,255,0.92)"
                : "#111827",
            "text-halo-width": 1.3,
          },
        });
      }

      setStyleEpoch((e) => e + 1);
    });

    map.on("error", (err) => {
      // Fall back to OSM standard raster only if the OpenFreeMap style manifest itself fails to load
      if (activeStyleModeRef.current === "streets" && !map.isStyleLoaded()) {
        const msg = String((err as { error?: { message?: string } })?.error?.message ?? "");
        if (!msg.includes("abort")) {
          activeStyleModeRef.current = "satellite";
          map.setStyle(buildOsmFallbackStyle());
        }
      }
    });

    const stopSpin = () => setIsSpinning(false);
    map.on("dragstart", stopSpin);
    map.on("wheel", stopSpin);

    map.on("click", "event-clusters", async (e) => {
      const feature = e.features?.[0];
      const clusterId = feature?.properties?.cluster_id;
      const src = map.getSource("kalantra-events") as
        | maplibregl.GeoJSONSource
        | undefined;
      if (!src || clusterId == null) return;
      const zoom = await src.getClusterExpansionZoom(clusterId);
      const geom = feature?.geometry as GeoJSON.Point | undefined;
      if (geom) {
        map.easeTo({
          center: geom.coordinates as [number, number],
          zoom: Math.max(zoom, 4.5),
          pitch: 42,
          duration: 800,
        });
      }
    });

    map.on("click", "event-markers", (e) => {
      setIsSpinning(false);
      const id = Number(e.features?.[0]?.properties?.id);
      if (Number.isFinite(id)) onSelectEventRef.current(id);
    });

    map.on("click", "sst-resource-symbols", (e) => {
      setIsSpinning(false);
      const id = e.features?.[0]?.properties?.id;
      if (typeof id === "string" && id) onSelectResourceRef.current(id);
    });

    map.on("mouseenter", "sst-resource-symbols", (e) => {
      map.getCanvas().style.cursor = "pointer";
      const f = e.features?.[0];
      if (!f || f.geometry.type !== "Point") return;
      const coords = f.geometry.coordinates.slice() as [number, number];
      const props = f.properties ?? {};
      hoverPopup
        .setLngLat(coords)
        .setHTML(
          `<div style="font-size:12px;line-height:1.35;max-width:230px;">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#047857;">${String(props.categoryLabel ?? "")} · ${String(props.dataYear ?? 2026)}</div>
            <div style="font-weight:700;color:#111827;margin-top:1px;">${String(props.name ?? "")}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px;">${String(props.commodities ?? "")}</div>
            <div style="font-size:10px;color:#64748B;margin-top:3px;">${String(props.sourceCount ?? 1)} live source(s) · Click for evidence</div>
          </div>`
        )
        .addTo(map);
    });

    map.on("mouseleave", "sst-resource-symbols", () => {
      map.getCanvas().style.cursor = "";
      hoverPopup.remove();
    });

    map.on("click", "causal-arcs-base", (e) => {
      const id = Number(e.features?.[0]?.properties?.id);
      if (Number.isFinite(id)) onSelectLinkRef.current(id);
    });

    map.on("click", "causal-arcs-perspective", (e) => {
      const id = Number(e.features?.[0]?.properties?.id);
      if (Number.isFinite(id)) onSelectLinkRef.current(id);
    });

    map.on("mouseenter", "event-markers", (e) => {
      map.getCanvas().style.cursor = "pointer";
      const f = e.features?.[0];
      if (!f || f.geometry.type !== "Point") return;
      const coords = f.geometry.coordinates.slice() as [number, number];
      const props = f.properties ?? {};
      hoverPopup
        .setLngLat(coords)
        .setHTML(
          `<div style="font-size:12px;line-height:1.35;max-width:220px;">
            <div style="font-weight:700;color:#7A1F14;">${String(props.title ?? "")}</div>
            <div style="font-size:11px;color:#3B2A1E;margin-top:2px;">${String(props.dateLabel ?? "")} · ${String(props.locationName ?? "")}</div>
            <div style="font-size:10px;color:#6E5846;margin-top:3px;">Click pin for sources & perspectives</div>
          </div>`
        )
        .addTo(map);
    });

    map.on("mouseleave", "event-markers", () => {
      map.getCanvas().style.cursor = "";
      hoverPopup.remove();
    });

    map.on("mousemove", "earth-atlas-countries", (e) => {
      if (activeStyleModeRef.current !== "globe") return;
      const countryName = e.features?.[0]?.properties?.name;
      if (!countryName) return;
      map.setFilter("earth-atlas-country-hover", [
        "==",
        ["get", "name"],
        countryName,
      ]);
      const eventHits = map.queryRenderedFeatures(e.point, {
        layers: ["event-markers", "event-clusters"],
      });
      if (eventHits.length === 0) {
        hoverPopup
          .setLngLat(e.lngLat)
          .setHTML(
            `<div style="font-size:12px;font-weight:700;color:#3B2A1E;">${String(countryName)}</div>`
          )
          .addTo(map);
      }
    });

    map.on("mouseleave", "earth-atlas-countries", () => {
      if (activeStyleModeRef.current !== "globe") return;
      map.setFilter("earth-atlas-country-hover", ["==", ["get", "name"], ""]);
      hoverPopup.remove();
    });

    for (const layer of [
      "event-clusters",
      "causal-arcs-base",
      "causal-arcs-perspective",
    ]) {
      map.on("mouseenter", layer, () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", layer, () => {
        map.getCanvas().style.cursor = "";
      });
    }

    mapRef.current = map;
    return () => {
      hoverPopup.remove();
      map.remove();
      mapRef.current = null;
      setStyleEpoch(0);
    };
  }, []);

  // Switch cleanly between 3D Globe (Kalantra) and 2D Google Maps Pure Mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    globeCtrlRef.current?.setEnabled(globeEnabled);
    popupRef.current?.remove();

    const targetMode: "globe" | "streets" | "satellite" = globeEnabled
      ? "globe"
      : flatMapLayer;

    if (activeStyleModeRef.current === targetMode) return;
    activeStyleModeRef.current = targetMode;

    if (!globeEnabled) {
      setIsSpinning(false);
      map.setTerrain(null);
      map.easeTo({ pitch: 0, bearing: 0, duration: 350 });
      map.setMaxPitch(0);
      map.dragRotate.disable();
      map.touchZoomRotate.disableRotation();

      if (scaleCtrlRef.current && !map.hasControl(scaleCtrlRef.current)) {
        map.addControl(scaleCtrlRef.current, "bottom-right");
      }
      if (geolocateCtrlRef.current && !map.hasControl(geolocateCtrlRef.current)) {
        map.addControl(geolocateCtrlRef.current, "bottom-left");
      }

      if (flatMapLayer === "streets") {
        map.setStyle(OPENFREEMAP_BRIGHT_STYLE_URL);
      } else {
        map.setStyle(buildFlatSatelliteStyle());
      }
    } else {
      map.setMaxPitch(75);
      map.dragRotate.enable();
      map.touchZoomRotate.enableRotation();

      if (scaleCtrlRef.current && map.hasControl(scaleCtrlRef.current)) {
        map.removeControl(scaleCtrlRef.current);
      }
      if (geolocateCtrlRef.current && map.hasControl(geolocateCtrlRef.current)) {
        map.removeControl(geolocateCtrlRef.current);
      }

      map.setStyle(buildKalantraGlobeStyle());
      map.easeTo({ pitch: isTilted ? 28 : 0, duration: 500 });
    }
  }, [globeEnabled, flatMapLayer, isTilted]);

  // Sync live 2026 SST resources across BOTH Globe and Flat Google Maps modes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleEpoch === 0) return;
    const resSource = map.getSource("kalantra-sst-resources") as
      | maplibregl.GeoJSONSource
      | undefined;
    resSource?.setData(resourcesGeoJson);
  }, [styleEpoch, resourcesGeoJson]);

  // Smooth fly-in when user clicks or searches a 2026 SST resource
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleEpoch === 0 || !selectedResourceId) return;
    const target = resources.find((r) => r.id === selectedResourceId);
    if (target) {
      setIsSpinning(false);
      map.flyTo({
        center: [target.longitude, target.latitude],
        zoom: globeEnabled ? Math.max(map.getZoom(), 6.5) : Math.max(map.getZoom(), 11),
        pitch: globeEnabled && isTilted ? 44 : 0,
        duration: 1100,
        essential: true,
      });
    }
  }, [styleEpoch, selectedResourceId, resources, globeEnabled, isTilted]);

  // Sync dynamic event/link/person sources when in Globe mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleEpoch === 0 || !globeEnabled) return;
    if (activeStyleModeRef.current !== "globe") return;

    const evSource = map.getSource("kalantra-events") as
      | maplibregl.GeoJSONSource
      | undefined;
    const linkSource = map.getSource("kalantra-links") as
      | maplibregl.GeoJSONSource
      | undefined;
    const personSource = map.getSource("kalantra-persons") as
      | maplibregl.GeoJSONSource
      | undefined;

    evSource?.setData(visibleEventsGeoJson);
    linkSource?.setData(linksGeoJson);
    personSource?.setData(personsGeoJson);
  }, [
    styleEpoch,
    globeEnabled,
    visibleEventsGeoJson,
    linksGeoJson,
    personsGeoJson,
  ]);

  // Sync Basemap Mode inside Globe mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleEpoch === 0 || !globeEnabled) return;
    if (activeStyleModeRef.current !== "globe") return;
    if (!map.getLayer("earth-satellite-layer")) return;

    const vis = (show: boolean) => (show ? "visible" : "none");
    map.setLayoutProperty(
      "earth-satellite-layer",
      "visibility",
      vis(basemapMode === "satellite")
    );
    map.setLayoutProperty(
      "earth-sentinel-layer",
      "visibility",
      vis(basemapMode === "physical")
    );
    map.setLayoutProperty(
      "earth-atlas-countries",
      "visibility",
      vis(basemapMode === "atlas")
    );
    map.setLayoutProperty(
      "earth-atlas-country-borders",
      "visibility",
      vis(basemapMode === "atlas")
    );
    map.setLayoutProperty(
      "earth-atlas-country-hover",
      "visibility",
      vis(basemapMode === "atlas")
    );
    map.setLayoutProperty(
      "earth-atlas-country-labels",
      "visibility",
      vis(basemapMode === "atlas")
    );
    map.setLayoutProperty(
      "earth-hillshade",
      "visibility",
      vis(basemapMode === "atlas" && terrain3D)
    );

    map.setPaintProperty(
      "earth-ocean-bg",
      "background-color",
      basemapMode === "atlas" ? "#2F6F8F" : "#0C2847"
    );
    map.setPaintProperty(
      "event-labels",
      "text-color",
      basemapMode === "atlas" ? "#3B2A1E" : "#FFF9EB"
    );
    map.setPaintProperty(
      "event-labels",
      "text-halo-color",
      basemapMode === "atlas" ? "#FBF5E8" : "#111827"
    );
  }, [styleEpoch, globeEnabled, basemapMode, terrain3D]);

  // Sync 3D Terrain Elevation Relief inside Globe mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleEpoch === 0 || !globeEnabled) return;
    if (activeStyleModeRef.current !== "globe") return;
    if (!map.getSource("terrain-dem")) return;

    if (terrain3D) {
      map.setTerrain({ source: "terrain-dem", exaggeration: 1.45 });
    } else {
      map.setTerrain(null);
    }
    if (map.getLayer("earth-hillshade")) {
      map.setLayoutProperty(
        "earth-hillshade",
        "visibility",
        basemapMode === "atlas" && terrain3D ? "visible" : "none"
      );
    }
  }, [styleEpoch, globeEnabled, terrain3D, basemapMode]);

  // Smooth Google-Earth fly-in on selected event (only when Globe enabled)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleEpoch === 0 || !globeEnabled || selectedEventId == null) return;
    const target = events.find((e) => e.id === selectedEventId);
    if (target) {
      setIsSpinning(false);
      map.flyTo({
        center: [target.longitude, target.latitude],
        zoom: Math.max(map.getZoom(), 5.4),
        pitch: isTilted ? 46 : 0,
        bearing: 10,
        duration: 1350,
        essential: true,
      });
    }
  }, [styleEpoch, globeEnabled, selectedEventId, events, isTilted]);

  // Planetary spin loop (Globe mode only)
  useEffect(() => {
    if (!globeEnabled || !isSpinning || styleEpoch === 0 || !mapRef.current)
      return;
    let rafId = 0;
    const step = () => {
      const map = mapRef.current;
      if (!map) return;
      const c = map.getCenter();
      map.setCenter([c.lng + 0.08, c.lat]);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [globeEnabled, isSpinning, styleEpoch]);

  const flyHomeIndia = () => {
    const map = mapRef.current;
    if (!map) return;
    setIsSpinning(false);
    map.flyTo({
      center: [78.96, 21.5],
      zoom: 3.15,
      pitch: isTilted ? 30 : 0,
      bearing: 0,
      duration: 1200,
    });
  };

  const toggleTilt3D = () => {
    const next = !isTilted;
    setIsTilted(next);
    mapRef.current?.easeTo({
      pitch: next ? 50 : 0,
      duration: 600,
    });
  };

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background: !globeEnabled
          ? "#E5E7EB"
          : basemapMode === "atlas"
            ? "#F3E2BD"
            : "radial-gradient(ellipse at 50% 45%, #0f213d 0%, #070e1c 58%, #02050b 100%)",
      }}
    >
      {globeEnabled && basemapMode !== "atlas" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            backgroundImage:
              "radial-gradient(1px 1px at 14% 22%, #fff 90%, transparent), radial-gradient(1px 1px at 31% 74%, #dbeafe 90%, transparent), radial-gradient(1.5px 1.5px at 58% 18%, #fef3c7 90%, transparent), radial-gradient(1px 1px at 78% 36%, #fff 90%, transparent), radial-gradient(1.2px 1.2px at 87% 69%, #e0f2fe 90%, transparent), radial-gradient(1px 1px at 42% 84%, #fff 90%, transparent), radial-gradient(1px 1px at 66% 61%, #fff 90%, transparent), radial-gradient(1.3px 1.3px at 22% 46%, #fef9c3 90%, transparent)",
          }}
        />
      )}

      <div
        ref={containerRef}
        aria-label={
          globeEnabled
            ? "Kalantra interactive 3D Earth globe"
            : "Detailed 2D street and satellite map"
        }
        className="h-full w-full"
      />

      {/* When Globe is DISABLED: Pure Google Maps Style Layer Toggle + Return to Globe */}
      {!globeEnabled ? (
        <div className="fixed left-3 top-3 z-30 flex items-center gap-1 rounded-lg border border-slate-300 bg-white/95 p-1 text-xs font-medium text-slate-800 shadow-md">
          <button
            type="button"
            onClick={() => setFlatMapLayer("streets")}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 transition ${
              flatMapLayer === "streets"
                ? "bg-slate-900 text-white"
                : "hover:bg-slate-100"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>Map</span>
          </button>
          <button
            type="button"
            onClick={() => setFlatMapLayer("satellite")}
            className={`rounded-md px-2.5 py-1.5 transition ${
              flatMapLayer === "satellite"
                ? "bg-slate-900 text-white"
                : "hover:bg-slate-100"
            }`}
          >
            Satellite
          </button>
          <span className="mx-0.5 h-4 w-px bg-slate-200" />
          <button
            type="button"
            onClick={() => setGlobeEnabled(true)}
            className="flex items-center gap-1 rounded-md px-2.5 py-1.5 font-semibold text-oxblood hover:bg-oxblood/10"
          >
            <Globe2 className="h-3.5 w-3.5" />
            <span>Enable Globe</span>
          </button>
        </div>
      ) : (
        /* When Globe is ENABLED: Kalantra 3D Globe Camera & Basemap Bar */
        <div className="atlas-card absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11px]">
          {(
            [
              ["satellite", "Earth 3D"],
              ["physical", "Natural"],
              ["atlas", "Atlas"],
            ] as [BasemapMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setBasemapMode(mode)}
              className={`rounded-full px-2.5 py-1 font-semibold transition ${
                basemapMode === mode
                  ? "bg-oxblood text-panel"
                  : "text-ink-muted hover:bg-parchment"
              }`}
            >
              {label}
            </button>
          ))}

          <span className="mx-0.5 h-4 w-px bg-atlas-border" />

          <button
            type="button"
            onClick={toggleTilt3D}
            title="Tilt 3D horizon view"
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
              isTilted
                ? "bg-ink text-panel"
                : "text-ink-muted hover:bg-parchment"
            }`}
          >
            <Rotate3d className="h-3.5 w-3.5" />
            <span>Tilt 3D</span>
          </button>

          <button
            type="button"
            onClick={() => setTerrain3D(!terrain3D)}
            title="Toggle 3D elevation relief"
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
              terrain3D
                ? "bg-ocean text-panel"
                : "text-ink-muted hover:bg-parchment"
            }`}
          >
            <Mountain className="h-3.5 w-3.5" />
            <span>Terrain</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSpinning((s) => !s)}
            title="Auto-rotate globe"
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
              isSpinning
                ? "bg-atlas-gold text-panel"
                : "text-ink-muted hover:bg-parchment"
            }`}
          >
            {isSpinning ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Spin</span>
          </button>

          <button
            type="button"
            onClick={flyHomeIndia}
            title="Fly to India"
            className="flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-oxblood hover:bg-parchment"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>India</span>
          </button>

          <button
            type="button"
            onClick={() => setGlobeEnabled(false)}
            title="Disable globe and open pure detailed 2D Google Maps view"
            className="flex items-center gap-1 rounded-full border border-atlas-border px-2.5 py-1 font-semibold text-ink hover:bg-parchment"
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Flat Map</span>
          </button>
        </div>
      )}
    </div>
  );
}
