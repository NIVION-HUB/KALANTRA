import { describe, expect, it } from "vitest";
import {
  computeEventVisibilityAndOpacity,
  formatHistoricalDate,
  fromContinuousYear,
  sliderToYear,
  toContinuousYear,
  yearToSlider,
} from "@/lib/chronology/fade";
import { filterLinksByLens, simulateRemoveCause } from "@/lib/graph/causalGraph";
import { buildGreatCircleArc } from "@/lib/geo/greatCircle";
import {
  getColoredCountriesAtlasData,
  getWorldLandGeoJson,
} from "@/lib/geo/worldLand";
import { neighbors } from "topojson-client";
import type { GeometryCollection, GeometryObject, Topology } from "topojson-specification";
import countries50m from "world-atlas/countries-50m.json";
import {
  buildDeterministicNarrative,
  lintNeutralityTone,
  verifyNarrativeCitations,
} from "@/lib/narrative/synthesizer";
import { EventSubmissionSchema } from "@/lib/validation/submission";
import { classifyRawResource } from "@/lib/scrapers/sstCategories";
import { mergeScrapedResources } from "@/lib/scrapers/resourceScraper";
import { useAtlasStore } from "@/store/useAtlasStore";
import type {
  CausalLinkRecord,
  EraRecord,
  EvidenceClaim,
  EventRecord,
  ReadingLens,
} from "@/types/kalantra";

const sampleEras: EraRecord[] = [
  {
    id: 1,
    slug: "deep-prehistory",
    countryCode: "IN",
    title: "Deep Prehistory",
    startYear: -2_000_000,
    endYear: -7000,
    defaultGranularity: "deep_time",
    fadeWindowYears: 500_000,
    displayOrder: 1,
  },
  {
    id: 2,
    slug: "indus-neolithic",
    countryCode: "IN",
    title: "Neolithic & Indus-Sarasvati",
    startYear: -7000,
    endYear: -1300,
    defaultGranularity: "century",
    fadeWindowYears: 1000,
    displayOrder: 2,
  },
  {
    id: 3,
    slug: "colonial-modern",
    countryCode: "IN",
    title: "Colonial & Modern",
    startYear: 1757,
    endYear: 2026,
    defaultGranularity: "year",
    fadeWindowYears: 50,
    displayOrder: 3,
  },
];

function makeEvent(partial: Partial<EventRecord> & { id: number; startYear: number }): EventRecord {
  return {
    slug: `event-${partial.id}`,
    eraId: 1,
    title: `Event ${partial.id}`,
    summaryFactual: "Verified factual summary with archival backing.",
    eventType: "event",
    datePrecision: "year",
    datingMethod: "archival_record",
    latitude: 28.6,
    longitude: 77.2,
    locationName: "Delhi",
    coordinatePrecision: "exact_site",
    primaryCountryCode: "IN",
    countryCodes: ["IN"],
    macroRegion: "north",
    sensitivityTier: "standard",
    isContested: false,
    publishedVersion: 1,
    reviewerCount: 1,
    sources: [{ sourceId: 1, pageOrFolio: "p. 1", stance: "supports" }],
    perspectives: [],
    claims: [],
    narratives: [],
    ...partial,
  };
}

describe("Chronology & Deep-Time Engine", () => {
  it("handles BCE/CE transitions cleanly without year 0", () => {
    expect(toContinuousYear(-1)).toBe(0);
    expect(toContinuousYear(1)).toBe(1);
    expect(fromContinuousYear(0)).toBe(-1);
    expect(fromContinuousYear(1)).toBe(1);
    expect(() => toContinuousYear(0)).toThrow();
  });

  it("formats Ma, ka, BCE, circa ranges, and CE dates cleanly", () => {
    expect(formatHistoricalDate(-1_510_000)).toBe("c. 1.51 Ma BCE");
    expect(formatHistoricalDate(-385_000)).toBe("c. 385 ka BCE");
    expect(formatHistoricalDate(-2600, null, -2600, -1900)).toBe("c. 2,600–1,900 BCE");
    expect(formatHistoricalDate(1857, 5)).toBe("May 1857 CE");
  });

  it("maps piecewise slider across ~2.0 Ma BCE to CE round-trip", () => {
    const start = sliderToYear(0, sampleEras);
    expect(start.year).toBeLessThanOrEqual(-1_900_000);

    const t1857 = yearToSlider(1857, sampleEras);
    const back = sliderToYear(t1857, sampleEras);
    expect(back.year).toBeCloseTo(1857, -1);
  });

  it("applies perspective dating override and month/year fade with focus override", () => {
    const ev = makeEvent({
      id: 10,
      startYear: -1500,
      circaMinYear: -1500,
      circaMaxYear: -1200,
      perspectives: [
        {
          id: 99,
          eventId: 10,
          groupSlug: "early-chronology",
          perspectiveCategory: "textual_chronology",
          heldByLabel: "School B",
          stanceSummary: "Earlier textual chronology",
          accountText: "Account based on astronomical and textual synthesis.",
          proposedStartYear: -2000,
          proposedCircaMinYear: -2200,
          proposedCircaMaxYear: -1900,
          evidenceGrade: "scholarly_debated",
          displayOrder: 2,
          sources: [{ sourceId: 2, pageOrFolio: "p. 44", stance: "supports" }],
        },
      ],
    });

    const baselineAt1800BCE = computeEventVisibilityAndOpacity(
      ev,
      { year: -1800, month: 1 },
      1000,
      { mode: "all_perspectives" },
      new Set()
    );
    expect(baselineAt1800BCE.visible).toBe(false);

    const lensB: ReadingLens = {
      mode: "perspective",
      groupSlug: "early-chronology",
      label: "School B",
    };
    const underLensB = computeEventVisibilityAndOpacity(
      ev,
      { year: -1800, month: 1 },
      1000,
      lensB,
      new Set()
    );
    expect(underLensB.visible).toBe(true);
    expect(underLensB.opacity).toBeGreaterThan(0.25);

    const monthEv = makeEvent({ id: 11, startYear: 1857, startMonth: 5, endYear: 1857, endMonth: 5 });
    const focused = computeEventVisibilityAndOpacity(
      monthEv,
      { year: 1858, month: 12 },
      2,
      { mode: "all_perspectives" },
      new Set([11])
    );
    expect(focused.opacity).toBe(1);
  });
});

describe("Causal Graph & Remove-a-Cause Simulation", () => {
  const e1 = makeEvent({ id: 1, startYear: 1857 });
  const e2 = makeEvent({ id: 2, startYear: 1857 });
  const e3 = makeEvent({ id: 3, startYear: 1857 });
  const e4 = makeEvent({ id: 4, startYear: 1858 });

  const links: CausalLinkRecord[] = [
    {
      id: 1,
      causeId: 1,
      effectId: 2,
      explanationFactual: "A -> B",
      strength: "strong",
      perspectiveId: null,
      sources: [{ sourceId: 1, pageOrFolio: "p. 10", stance: "supports" }],
    },
    {
      id: 2,
      causeId: 2,
      effectId: 1, // Deliberate feedback cycle
      explanationFactual: "B -> A cycle",
      strength: "moderate",
      perspectiveId: null,
      sources: [{ sourceId: 1, pageOrFolio: "p. 12", stance: "supports" }],
    },
    {
      id: 3,
      causeId: 2,
      effectId: 3,
      explanationFactual: "B -> C",
      strength: "strong",
      perspectiveId: null,
      sources: [{ sourceId: 1, pageOrFolio: "p. 15", stance: "supports" }],
    },
    {
      id: 4,
      causeId: 4,
      effectId: 3, // Second independent cause for C
      explanationFactual: "D -> C",
      strength: "strong",
      perspectiveId: null,
      sources: [{ sourceId: 1, pageOrFolio: "p. 20", stance: "supports" }],
    },
  ];

  it("handles cycles without infinite loops and separates weakened vs no_recorded_support", () => {
    const impact = simulateRemoveCause(new Set([1]), [e1, e2, e3, e4], links);
    expect(impact.get(1)?.status).toBe("removed");
    expect(impact.get(2)?.status).toBe("no_recorded_support");
    expect(impact.get(3)?.status).toBe("weakened");
    expect(impact.get(3)?.remainingCauses).toBe(1);
    expect(impact.get(3)?.totalCauses).toBe(2);
    expect(impact.get(4)?.status).toBe("normal");
  });

  it("filters causal links cleanly by Reading Lens", () => {
    const perspEvent = makeEvent({
      id: 5,
      startYear: 1857,
      perspectives: [
        {
          id: 50,
          eventId: 5,
          groupSlug: "persp-a",
          perspectiveCategory: "historiographical",
          heldByLabel: "Perspective A",
          stanceSummary: "A view",
          accountText: "Detailed calm account from Perspective A.",
          evidenceGrade: "scholarly_debated",
          displayOrder: 1,
          sources: [{ sourceId: 1, pageOrFolio: "p. 5", stance: "supports" }],
        },
      ],
    });
    const mixedLinks: CausalLinkRecord[] = [
      ...links,
      {
        id: 99,
        causeId: 1,
        effectId: 5,
        explanationFactual: "Perspective A fork",
        strength: "disputed",
        perspectiveId: 50,
        perspectiveGroupSlug: "persp-a",
        sources: [{ sourceId: 1, pageOrFolio: "p. 99", stance: "supports" }],
      },
    ];

    expect(
      filterLinksByLens(mixedLinks, [e1, e2, e3, e4, perspEvent], {
        mode: "evidence_only",
      }).some((l) => l.id === 99)
    ).toBe(false);

    expect(
      filterLinksByLens(mixedLinks, [e1, e2, e3, e4, perspEvent], {
        mode: "perspective",
        groupSlug: "persp-a",
        label: "Perspective A",
      }).some((l) => l.id === 99)
    ).toBe(true);
  });
});

describe("Geospatial Arcs, Narrative Verification & Proof Submission Gates", () => {
  it("densifies great-circle arcs across the sphere", () => {
    const arc = buildGreatCircleArc([77.7, 28.98], [-0.12, 51.5], 16);
    expect(arc.length).toBe(17);
    expect(arc[0]).toEqual([77.7, 28.98]);
  });

  it("loads Natural Earth physical landmass polygons for offline globe fallback", () => {
    const land = getWorldLandGeoJson();
    expect(land.type).toBe("FeatureCollection");
    expect(land.features.length).toBeGreaterThan(0);
  });

  it("assigns distinct non-colliding atlas colors to every bordering country", () => {
    const { countries, labels } = getColoredCountriesAtlasData();
    expect(countries.features.length).toBeGreaterThan(200);
    expect(labels.features.length).toBeGreaterThan(150);

    const topology = countries50m as unknown as Topology<{
      countries: GeometryCollection;
    }>;
    const adj = neighbors(
      topology.objects.countries.geometries as GeometryObject[]
    );

    for (let i = 0; i < countries.features.length; i++) {
      const myColor = countries.features[i]?.properties?.atlasColor;
      expect(myColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      for (const nIdx of adj[i] ?? []) {
        const neighborColor = countries.features[nIdx]?.properties?.atlasColor;
        expect(myColor).not.toBe(neighborColor);
      }
    }
  });

  it("blocks ungrounded or biased sentences in narrative verification", () => {
    const claims: EvidenceClaim[] = [
      {
        id: 1,
        eventId: 1,
        perspectiveId: null,
        claimText: "On 10 May 1857, sepoys in Meerut broke open the regimental magazine.",
        claimOrder: 1,
        sourceId: 10,
        pageOrFolio: "Vol. I, p. 42",
      },
    ];

    const built = buildDeterministicNarrative(1, null, claims);
    expect(built?.status).toBe("published");
    expect(built?.verifierScore).toBe(1);

    const badVerify = verifyNarrativeCitations(
      [{ sentenceIndex: 0, text: "An evil faction obviously plotted everything.", claimIds: [], sourceIds: [] }],
      claims
    );
    expect(badVerify.valid).toBe(false);
    expect(badVerify.uncoveredSentences).toEqual([0]);
    expect(lintNeutralityTone("An evil ruler ruled.").passed).toBe(false);
  });

  it("rejects contributor submissions lacking source proof or charter sign-off", () => {
    const unsourced = EventSubmissionSchema.safeParse({
      charterAccepted: true,
      targetType: "event",
      sensitivityTier: "standard",
      title: "Sample Event",
      summaryFactual: "Long enough factual description backed by archival documents.",
      startYear: 1857,
      datePrecision: "day",
      datingMethod: "archival_record",
      latitude: 28.98,
      longitude: 77.7,
      locationName: "Meerut",
      primaryCountryCode: "IN",
      macroRegion: "north",
      sources: [],
    });
    expect(unsourced.success).toBe(false);

    const sourced = EventSubmissionSchema.safeParse({
      charterAccepted: true,
      targetType: "event",
      sensitivityTier: "standard",
      title: "Meerut Cantonment Uprising",
      summaryFactual: "Recorded archival facts detailing dates and primary cantonment locations.",
      startYear: 1857,
      startMonth: 5,
      datePrecision: "day",
      datingMethod: "archival_record",
      latitude: 28.98,
      longitude: 77.7,
      locationName: "Meerut",
      primaryCountryCode: "IN",
      macroRegion: "north",
      sources: [
        {
          authorOrCreator: "National Archives of India",
          title: "Foreign & Political Consultations, May 1857",
          kind: "primary_archival",
          externalResolver: "physical_archive",
          pageOrFolio: "Folio 14",
          archiveCallNumber: "NAI/1857/FP-14",
        },
      ],
    });
    expect(sourced.success).toBe(true);
  });

  it("toggles pure 2D map mode cleanly when globe is disabled", () => {
    const store = useAtlasStore.getState();
    expect(store.globeEnabled).toBe(true);
    store.setGlobeEnabled(false);
    store.setFlatMapLayer("satellite");
    expect(useAtlasStore.getState().globeEnabled).toBe(false);
    expect(useAtlasStore.getState().flatMapLayer).toBe("satellite");
    store.setGlobeEnabled(true);
    store.setFlatMapLayer("streets");
  });

  it("classifies SST resource strings and merges corroborating scraped sources", () => {
    expect(classifyRawResource("Jharia coal mine")).toBe("coal");
    expect(classifyRawResource("Kolar gold fields")).toBe("gold");
    expect(classifyRawResource("Zawar silver lead zinc mine")).toBe("silver_zinc");
    expect(classifyRawResource("Bailadila iron ore deposit")).toBe("iron_ore");
    expect(classifyRawResource("Tarapur nuclear power plant")).toBe("uranium_atomic");
    expect(classifyRawResource("Bhakra hydroelectric dam")).toBe("hydro_dam");

    const now = "2026-06-14T10:00:00Z";
    const merged = mergeScrapedResources([
      [
        {
          id: "wd-Q1",
          name: "Jharia Coalfield",
          category: "coal",
          commodities: ["coal"],
          latitude: 23.75,
          longitude: 86.42,
          countryCode: "IN",
          dataYear: 2026,
          fetchedAt: now,
          sources: [
            {
              provider: "wikidata",
              label: "Wikidata (Q1)",
              url: "https://www.wikidata.org/wiki/Q1",
              recordId: "Q1",
              retrievedAt: now,
            },
          ],
        },
      ],
      [
        {
          id: "osm-1",
          name: "Jharia Coalfield",
          category: "coal",
          commodities: ["coal"],
          latitude: 23.751,
          longitude: 86.421,
          operator: "BCCL",
          countryCode: "IN",
          dataYear: 2026,
          fetchedAt: now,
          sources: [
            {
              provider: "openstreetmap",
              label: "OpenStreetMap (way/1)",
              url: "https://www.openstreetmap.org/way/1",
              recordId: "way/1",
              retrievedAt: now,
            },
          ],
        },
      ],
    ]);

    expect(merged).toHaveLength(1);
    expect(merged[0]?.sources).toHaveLength(2);
    expect(merged[0]?.operator).toBe("BCCL");
  });
});
