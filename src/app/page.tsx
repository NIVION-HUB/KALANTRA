"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FilePlus2,
  List,
  Maximize2,
  Pause,
  Play,
  Scale,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AtlasGlobe } from "@/components/globe/AtlasGlobe";
import { AccessibleListView } from "@/components/panels/AccessibleListView";
import { DisplayPanel } from "@/components/panels/DisplayPanel";
import { ExploreOrRecordPanel } from "@/components/panels/ExploreOrRecordPanel";
import { ResourceDetailCard } from "@/components/panels/ResourceDetailCard";
import { SstResourceFilter } from "@/components/panels/SstResourceFilter";
import { TravelToPanel } from "@/components/panels/TravelToPanel";
import {
  CAUSAL_LINKS,
  COUNTRIES,
  ERAS,
  EVENTS,
  PERSONS,
  SOURCES,
} from "@/data/seedCorpus";
import {
  computeEventVisibilityAndOpacity,
  formatHistoricalDate,
  sliderToYear,
  yearToSlider,
} from "@/lib/chronology/fade";
import { filterLinksByLens, simulateRemoveCause } from "@/lib/graph/causalGraph";
import { useAtlasStore } from "@/store/useAtlasStore";
import type {
  CausalLinkRecord,
  CountrySlot,
  EraRecord,
  EventRecord,
  PersonRecord,
  SourceRecord,
} from "@/types/kalantra";
import type { ResourcesApiResponse, ScrapedResourceRecord } from "@/types/resources";

interface PeriodApiResponse {
  eras: EraRecord[];
  countries: CountrySlot[];
  events: EventRecord[];
  links: CausalLinkRecord[];
  sources: SourceRecord[];
  persons: PersonRecord[];
}

export default function KalantraAtlasPage() {
  const {
    countryScope,
    cursorYear,
    cursorMonth,
    granularity,
    globeEnabled,
    readingLens,
    selectedEventId,
    selectedLinkId,
    selectedResourceId,
    removedEventIds,
    searchQuery,
    listViewOpen,
    displayToggles,
    setCursor,
    selectEvent,
    selectLink,
    selectResource,
    setListViewOpen,
  } = useAtlasStore();

  const [isPlaying, setIsPlaying] = useState(false);
  const queryClient = useQueryClient();

  const { data } = useQuery<PeriodApiResponse>({
    queryKey: ["kalantra-period", "all"],
    queryFn: async () => {
      const res = await fetch("/api/periods/all");
      if (!res.ok) throw new Error("Failed to load period corpus");
      return res.json();
    },
    initialData: {
      eras: ERAS,
      countries: COUNTRIES,
      events: EVENTS,
      links: CAUSAL_LINKS,
      sources: SOURCES,
      persons: PERSONS,
    },
  });

  const activeResourceCountry = countryScope === "ALL" ? "IN" : countryScope;
  const resourcesQuery = useQuery<ResourcesApiResponse>({
    queryKey: ["kalantra-resources-2026", activeResourceCountry],
    queryFn: async () => {
      const res = await fetch(
        `/api/resources?country=${encodeURIComponent(activeResourceCountry)}&year=2026`
      );
      if (!res.ok) throw new Error("Failed to scrape live 2026 resources");
      return res.json();
    },
    staleTime: 60 * 60 * 1000,
  });

  const resources = resourcesQuery.data?.resources ?? [];
  const selectedResource: ScrapedResourceRecord | null =
    selectedResourceId != null
      ? resources.find((r) => r.id === selectedResourceId) ?? null
      : null;

  const refreshLiveResources = async () => {
    const res = await fetch(
      `/api/resources?country=${encodeURIComponent(activeResourceCountry)}&year=2026&refresh=1`
    );
    if (res.ok) {
      const fresh = (await res.json()) as ResourcesApiResponse;
      queryClient.setQueryData(
        ["kalantra-resources-2026", activeResourceCountry],
        fresh
      );
    }
  };

  const eras = data.eras;
  const countries = data.countries;
  const allEvents = data.events;
  const allLinks = data.links;
  const sources = data.sources;
  const persons = data.persons;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      const curT = yearToSlider(cursorYear, eras);
      const nextT = curT >= 1 ? 0 : Math.min(1, curT + 0.015);
      const mapped = sliderToYear(nextT, eras);
      setCursor(mapped.year, 12, mapped.era.slug);
    }, 650);
    return () => clearInterval(timer);
  }, [isPlaying, cursorYear, eras, setCursor]);

  const activeLinks = useMemo(
    () => filterLinksByLens(allLinks, allEvents, readingLens),
    [allLinks, allEvents, readingLens]
  );

  const causalImpacts = useMemo(
    () => simulateRemoveCause(new Set(removedEventIds), allEvents, activeLinks),
    [removedEventIds, allEvents, activeLinks]
  );

  const visibleEvents = useMemo(() => {
    const eraFadeMap = new Map(eras.map((e) => [e.id, e.fadeWindowYears]));
    const q = searchQuery.trim().toLowerCase();

    return allEvents.filter((ev) => {
      if (
        countryScope !== "ALL" &&
        ev.primaryCountryCode !== countryScope &&
        !ev.countryCodes.includes(countryScope)
      ) {
        return false;
      }
      if (displayToggles.contestedOnly && !ev.isContested) return false;

      if (q) {
        const hay = `${ev.title} ${ev.locationName} ${ev.historicalPlaceName ?? ""} ${ev.summaryFactual}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      const fadeWin = eraFadeMap.get(ev.eraId) ?? 100;
      const { visible } = computeEventVisibilityAndOpacity(
        ev,
        { year: cursorYear, month: cursorMonth },
        fadeWin,
        readingLens,
        new Set()
      );
      return visible;
    });
  }, [
    allEvents,
    eras,
    countryScope,
    displayToggles.contestedOnly,
    searchQuery,
    cursorYear,
    cursorMonth,
    readingLens,
  ]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-parchment text-ink">
      {/* Center Globe / Full-Screen Google Maps Layer */}
      <div
        className={
          globeEnabled
            ? "relative h-[52vh] w-full lg:fixed lg:inset-0 lg:h-screen"
            : "fixed inset-0 h-screen w-screen"
        }
      >
        <AtlasGlobe
          events={visibleEvents}
          links={activeLinks}
          persons={persons}
          eras={eras}
          resources={resources}
          cursorYear={cursorYear}
          cursorMonth={cursorMonth}
          readingLens={readingLens}
          selectedEventId={selectedEventId}
          selectedLinkId={selectedLinkId}
          selectedResourceId={selectedResourceId}
          causalImpacts={causalImpacts}
          displayToggles={displayToggles}
          onSelectEvent={(id) => selectEvent(id)}
          onSelectLink={(id) => {
            selectEvent(null);
            selectLink(id);
          }}
          onSelectResource={(id) => selectResource(id)}
        />
      </div>

      {/* When Globe is DISABLED: Pure Google Maps Search Bar + SST 2026 Layer Filter Chips + Resource Evidence Card */}
      {!globeEnabled && (
        <>
          <SstResourceFilter
            variant="google-bar"
            resources={resources}
            isLoading={resourcesQuery.isLoading}
            isFetching={resourcesQuery.isFetching}
            fetchedAt={resourcesQuery.data?.fetchedAt}
            onRefresh={refreshLiveResources}
            onPickResource={(res) => selectResource(res.id)}
          />
          {selectedResource && (
            <div className="fixed right-3 top-14 z-30 w-80 sm:w-96">
              <ResourceDetailCard
                resource={selectedResource}
                variant="google"
                onClose={() => selectResource(null)}
              />
            </div>
          )}
        </>
      )}

      {/* When Globe is ENABLED: Full Kalantra Historical + 2026 SST Atlas Interface */}
      {globeEnabled && (
        <>
          {/* Top Center Kalantra Emblem & Active Chronology Badge */}
          <header className="pointer-events-none relative z-20 mx-auto flex w-fit flex-col items-center pt-2 lg:fixed lg:left-1/2 lg:top-4 lg:-translate-x-1/2 lg:pt-0">
            <div className="atlas-card pointer-events-auto flex items-center gap-3 rounded-lg px-4 py-2">
              <svg
                aria-hidden="true"
                viewBox="0 0 32 32"
                className="h-7 w-7 text-oxblood"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <circle cx="16" cy="16" r="12" />
                <circle cx="16" cy="16" r="4" />
                <path d="M16 2v6M16 24v6M2 16h6M24 16h6M6.1 6.1l4.2 4.2M21.7 21.7l4.2 4.2M25.9 6.1l-4.2 4.2M10.3 21.7l-4.2 4.2" />
              </svg>
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-sm font-bold tracking-widest uppercase text-ink-muted">
                    Kalantra
                  </span>
                  <span className="font-display text-2xl font-bold text-ink">
                    {formatHistoricalDate(
                      cursorYear,
                      granularity === "month" ? cursorMonth : null
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-ink-muted">
                  <span>India / Ancient Bharat</span>
                  <span>·</span>
                  <span className="flex items-center gap-1 font-medium text-oxblood">
                    <Scale className="h-3 w-3" />
                    {readingLens.mode === "all_perspectives"
                      ? "All Perspectives"
                      : readingLens.mode === "evidence_only"
                        ? "Evidence Baseline Only"
                        : `Lens: ${readingLens.label}`}
                  </span>
                </div>
              </div>
            </div>
          </header>

          {/* Left Panel ("Travel to...") */}
          <div className="relative z-20 mx-auto mt-3 px-3 lg:fixed lg:left-4 lg:top-4 lg:mx-0 lg:mt-0 lg:px-0">
            <TravelToPanel eras={eras} countries={countries} />
          </div>

          {/* Right Panels ("Display..." + "Explore / Record Card / Resource Evidence") */}
          <div className="relative z-20 mx-auto mt-3 flex flex-col gap-3 px-3 pb-20 lg:fixed lg:right-4 lg:top-4 lg:mt-0 lg:max-h-[calc(100vh-4.5rem)] lg:items-end lg:overflow-y-auto lg:px-0 lg:pb-1 lg:pr-1">
            <DisplayPanel
              resources={resources}
              resourcesLoading={resourcesQuery.isLoading}
              resourcesFetching={resourcesQuery.isFetching}
              resourcesFetchedAt={resourcesQuery.data?.fetchedAt}
              onRefreshResources={refreshLiveResources}
              onPickResource={(res) => selectResource(res.id)}
            />
            {selectedResource ? (
              <ResourceDetailCard
                resource={selectedResource}
                variant="atlas"
                onClose={() => selectResource(null)}
              />
            ) : (
              <ExploreOrRecordPanel
                visibleEvents={visibleEvents}
                allEvents={allEvents}
                activeLinks={activeLinks}
                sources={sources}
                causalImpacts={causalImpacts}
              />
            )}
          </div>

          {/* Bottom-Right Utility Bar */}
          <nav
            aria-label="Atlas tools and editorial navigation"
            className="fixed bottom-3 right-3 z-30 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              title={isPlaying ? "Pause timeline" : "Play timeline"}
              aria-label={isPlaying ? "Pause timeline" : "Play timeline"}
              className="atlas-card flex h-10 w-10 items-center justify-center rounded-md text-ink hover:border-oxblood hover:text-oxblood"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setListViewOpen(true)}
              title="Accessible List View"
              aria-label="Open accessible chronological list view"
              className="atlas-card flex h-10 w-10 items-center justify-center rounded-md text-ink hover:border-oxblood hover:text-oxblood"
            >
              <List className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title="Fullscreen"
              aria-label="Toggle fullscreen"
              className="atlas-card hidden h-10 w-10 items-center justify-center rounded-md text-ink hover:border-oxblood hover:text-oxblood sm:flex"
            >
              <Maximize2 className="h-4 w-4" />
            </button>

            <Link
              href="/contribute"
              className="atlas-card flex h-10 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-oxblood hover:bg-oxblood hover:text-panel"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>Contribute Proof</span>
            </Link>

            <Link
              href="/charter"
              className="atlas-card flex h-10 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-ink hover:border-oxblood hover:text-oxblood"
            >
              <ShieldAlert className="h-4 w-4 text-oxblood" />
              <span className="hidden sm:inline">Charter & Rules</span>
            </Link>
          </nav>

          {listViewOpen && (
            <AccessibleListView
              events={visibleEvents}
              sources={sources}
              onSelectEvent={(id) => selectEvent(id)}
              onClose={() => setListViewOpen(false)}
            />
          )}
        </>
      )}
    </main>
  );
}
