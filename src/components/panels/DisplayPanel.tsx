"use client";

import { Eye, RotateCcw } from "lucide-react";
import { SstResourceFilter } from "@/components/panels/SstResourceFilter";
import { useAtlasStore, type DisplayToggles } from "@/store/useAtlasStore";
import type { ScrapedResourceRecord } from "@/types/resources";

const LAYER_ITEMS: { key: keyof DisplayToggles; label: string }[] = [
  { key: "events", label: "Events" },
  { key: "persons", label: "Persons" },
  { key: "realms", label: "Realms" },
  { key: "causalArcs", label: "Causal Arcs" },
  { key: "contestedOnly", label: "Multi-Perspective Only" },
];

interface DisplayPanelProps {
  resources: ScrapedResourceRecord[];
  resourcesLoading: boolean;
  resourcesFetching: boolean;
  resourcesFetchedAt?: string;
  onRefreshResources: () => void;
  onPickResource: (res: ScrapedResourceRecord) => void;
}

export function DisplayPanel({
  resources,
  resourcesLoading,
  resourcesFetching,
  resourcesFetchedAt,
  onRefreshResources,
  onPickResource,
}: DisplayPanelProps) {
  const {
    displayToggles,
    toggleDisplayLayer,
    readingLens,
    setReadingLens,
    removedEventIds,
    clearRemovedCauses,
  } = useAtlasStore();

  return (
    <aside
      aria-label="Display filters and reading lens"
      className="atlas-card flex w-full flex-col gap-2.5 rounded-lg p-3.5 text-ink lg:w-80"
    >
      <div className="flex items-center justify-between border-b border-atlas-border pb-1.5">
        <h2 className="font-display text-sm font-bold tracking-wider uppercase text-ink">
          Display...
        </h2>
        <Eye className="h-3.5 w-3.5 text-ink-muted" />
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
        {LAYER_ITEMS.map(({ key, label }) => (
          <label
            key={key}
            className="flex cursor-pointer items-center justify-between rounded px-1 py-0.5 hover:bg-parchment/40"
          >
            <span className="text-ink">{label}</span>
            <input
              type="checkbox"
              checked={displayToggles[key]}
              onChange={() => toggleDisplayLayer(key)}
              className="h-3.5 w-3.5 accent-oxblood"
            />
          </label>
        ))}
      </div>

      {/* Live 2026 SST Geography & Resource Filter */}
      <SstResourceFilter
        variant="panel"
        resources={resources}
        isLoading={resourcesLoading}
        isFetching={resourcesFetching}
        fetchedAt={resourcesFetchedAt}
        onRefresh={onRefreshResources}
        onPickResource={onPickResource}
      />

      {/* Global Reading Lens Switcher ("Option on what they want to go") */}
      <div className="border-t border-atlas-border pt-2">
        <div className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          <span>Active Reading Lens</span>
          {readingLens.mode === "perspective" && (
            <button
              type="button"
              onClick={() => setReadingLens({ mode: "all_perspectives" })}
              className="text-oxblood underline"
            >
              Reset
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setReadingLens({ mode: "all_perspectives" })}
            className={`rounded border px-2 py-1 text-left ${
              readingLens.mode === "all_perspectives"
                ? "border-oxblood bg-oxblood text-panel"
                : "border-atlas-border bg-parchment/30 text-ink hover:bg-parchment"
            }`}
          >
            All Perspectives
          </button>
          <button
            type="button"
            onClick={() => setReadingLens({ mode: "evidence_only" })}
            className={`rounded border px-2 py-1 text-left ${
              readingLens.mode === "evidence_only"
                ? "border-oxblood bg-oxblood text-panel"
                : "border-atlas-border bg-parchment/30 text-ink hover:bg-parchment"
            }`}
          >
            Evidence Only
          </button>
        </div>
        {readingLens.mode === "perspective" && (
          <div className="mt-1.5 rounded border border-atlas-gold bg-atlas-gold/10 px-2 py-1 text-[11px] text-ink">
            Following Lens: <strong>{readingLens.label}</strong>
          </div>
        )}
      </div>

      {removedEventIds.length > 0 && (
        <button
          type="button"
          onClick={clearRemovedCauses}
          className="flex items-center justify-center gap-1.5 rounded border border-oxblood bg-oxblood/10 px-2 py-1 text-xs font-medium text-oxblood hover:bg-oxblood/20"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restore {removedEventIds.length} Removed Cause(s)
        </button>
      )}
    </aside>
  );
}
