"use client";

import { Filter, RefreshCw, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { SstIcon } from "@/components/panels/SstIcon";
import {
  ALL_SST_CATEGORY_IDS,
  SST_CATEGORIES,
} from "@/lib/scrapers/sstCategories";
import { useAtlasStore } from "@/store/useAtlasStore";
import type { ScrapedResourceRecord, SstCategoryId } from "@/types/resources";

interface SstResourceFilterProps {
  resources: ScrapedResourceRecord[];
  isLoading: boolean;
  isFetching: boolean;
  fetchedAt?: string;
  onRefresh: () => void;
  onPickResource: (res: ScrapedResourceRecord) => void;
  variant: "panel" | "google-bar";
}

export function SstResourceFilter({
  resources,
  isLoading,
  isFetching,
  fetchedAt,
  onRefresh,
  onPickResource,
  variant,
}: SstResourceFilterProps) {
  const {
    showSstResources,
    selectedSstCategories,
    resourceSearchQuery,
    setShowSstResources,
    toggleSstCategory,
    setSstCategories,
    setResourceSearchQuery,
  } = useAtlasStore();

  const [drawerOpen, setDrawerOpen] = useState(false);

  const countsByCategory = useMemo(() => {
    const counts = new Map<SstCategoryId, number>();
    for (const r of resources) {
      counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    }
    return counts;
  }, [resources]);

  const searchHits = useMemo(() => {
    const q = resourceSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return resources
      .filter((r) => {
        const hay = `${r.name} ${r.category} ${r.commodities.join(" ")} ${
          r.stateOrRegion ?? ""
        } ${r.operator ?? ""}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 12);
  }, [resources, resourceSearchQuery]);

  if (variant === "panel") {
    return (
      <div className="border-t border-atlas-border pt-2">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ink">
            <input
              type="checkbox"
              checked={showSstResources}
              onChange={(e) => setShowSstResources(e.target.checked)}
              className="h-3.5 w-3.5 accent-oxblood"
            />
            <span>SST Resources (2026)</span>
          </label>
          <div className="flex items-center gap-1.5 text-[10px]">
            <button
              type="button"
              onClick={() => {
                setShowSstResources(true);
                setSstCategories(ALL_SST_CATEGORY_IDS);
              }}
              className="text-oxblood hover:underline"
            >
              All
            </button>
            <span className="text-ink-muted">/</span>
            <button
              type="button"
              onClick={() => setSstCategories([])}
              className="text-ink-muted hover:underline"
            >
              None
            </button>
            <button
              type="button"
              onClick={onRefresh}
              title="Re-scrape live Wikidata, OpenStreetMap & USGS sources"
              className="ml-1 inline-flex items-center gap-0.5 rounded border border-atlas-border bg-parchment/50 px-1.5 py-0.5 text-[10px] font-semibold text-ink hover:border-oxblood"
            >
              <RefreshCw
                className={`h-2.5 w-2.5 ${isFetching ? "animate-spin" : ""}`}
              />
              <span>Live</span>
            </button>
          </div>
        </div>

        <label className="relative mb-2 block">
          <Search className="pointer-events-none absolute left-2 top-2 h-3 w-3 text-ink-muted" />
          <input
            type="search"
            value={resourceSearchQuery}
            onChange={(e) => setResourceSearchQuery(e.target.value)}
            placeholder="Search coal, gold, silver, dams (2026)..."
            className="w-full rounded border border-atlas-border bg-parchment/35 py-1 pl-7 pr-2 text-xs text-ink placeholder:text-ink-muted/70 focus:border-oxblood focus:outline-none"
          />
        </label>

        {searchHits.length > 0 && (
          <ul className="mb-2 max-h-36 space-y-1 overflow-y-auto rounded border border-atlas-border bg-parchment/60 p-1.5 text-xs">
            {searchHits.map((hit) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onClick={() => {
                    onPickResource(hit);
                    setResourceSearchQuery("");
                  }}
                  className="flex w-full items-center gap-2 rounded px-1.5 py-1 text-left hover:bg-panel"
                >
                  <SstIcon category={hit.category} size={16} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-ink">
                      {hit.name}
                    </div>
                    <div className="truncate text-[10px] text-ink-muted">
                      {hit.commodities.join(", ")} · {hit.sources.length} source(s)
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="max-h-40 space-y-1 overflow-y-auto pr-1 text-[11px]">
          {SST_CATEGORIES.map((cat) => {
            const count = countsByCategory.get(cat.id) ?? 0;
            const checked = selectedSstCategories.includes(cat.id);
            return (
              <label
                key={cat.id}
                className="flex cursor-pointer items-center justify-between gap-2 rounded px-1 py-0.5 hover:bg-parchment/40"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      if (!showSstResources) setShowSstResources(true);
                      toggleSstCategory(cat.id);
                    }}
                    className="h-3 w-3 accent-oxblood"
                  />
                  <SstIcon category={cat.id} size={15} />
                  <span className="truncate text-ink">{cat.shortLabel}</span>
                </span>
                <span className="text-[10px] text-ink-muted">{count}</span>
              </label>
            );
          })}
        </div>

        <div className="mt-1.5 flex items-center justify-between text-[10px] text-ink-muted">
          <span>
            {isLoading
              ? "Scraping live 2026 sources..."
              : `${resources.length} live 2026 records`}
          </span>
          {fetchedAt && <span>Updated {fetchedAt.slice(11, 16)} UTC</span>}
        </div>
      </div>
    );
  }

  // Google Maps style top-left Search & Filter Chips bar when Globe is disabled
  return (
    <div className="pointer-events-none fixed left-3 right-3 top-14 z-30 flex flex-col gap-2 sm:left-3 sm:right-auto sm:top-14 sm:max-w-2xl">
      {/* Search Bar */}
      <div className="pointer-events-auto relative flex items-center gap-1.5 rounded-full border border-slate-300 bg-white/95 px-3.5 py-2 shadow-lg backdrop-blur">
        <Search className="h-4 w-4 shrink-0 text-slate-500" />
        <input
          type="search"
          value={resourceSearchQuery}
          onChange={(e) => setResourceSearchQuery(e.target.value)}
          placeholder="Search 2026 mines, gold, silver, coal, iron ore, dams, ports..."
          className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        {resourceSearchQuery && (
          <button
            type="button"
            onClick={() => setResourceSearchQuery("")}
            aria-label="Clear search"
            className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 sm:inline">
          2026 Live
        </span>
        <button
          type="button"
          onClick={() => setDrawerOpen((o) => !o)}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
            drawerOpen
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Filter className="h-3 w-3" />
          <span>Filters ({selectedSstCategories.length})</span>
        </button>
        <button
          type="button"
          onClick={onRefresh}
          title="Refresh live scraped 2026 records"
          className="rounded-full border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
        </button>

        {/* Search Dropdown */}
        {searchHits.length > 0 && (
          <ul className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
            {searchHits.map((hit) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onClick={() => {
                    onPickResource(hit);
                    setResourceSearchQuery("");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-slate-100"
                >
                  <SstIcon category={hit.category} size={22} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {hit.name}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {hit.commodities.join(", ")}
                      {hit.stateOrRegion ? ` · ${hit.stateOrRegion}` : ""} ·{" "}
                      {hit.sources.length} source(s)
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Horizontal Google Maps Style Category Chips */}
      <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-1">
        {SST_CATEGORIES.map((cat) => {
          const active =
            showSstResources && selectedSstCategories.includes(cat.id);
          const count = countsByCategory.get(cat.id) ?? 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                if (!showSstResources) setShowSstResources(true);
                toggleSstCategory(cat.id);
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-sm transition ${
                active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white/95 text-slate-800 hover:bg-slate-100"
              }`}
            >
              <SstIcon category={cat.id} size={15} />
              <span>{cat.shortLabel}</span>
              <span className="opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Full Filter Popover Drawer */}
      {drawerOpen && (
        <div className="pointer-events-auto max-w-md rounded-xl border border-slate-300 bg-white/95 p-3 text-xs text-slate-800 shadow-xl backdrop-blur">
          <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="font-bold text-slate-900">
              SST Geography & Resources Filter (Year 2026)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowSstResources(true);
                  setSstCategories(ALL_SST_CATEGORY_IDS);
                }}
                className="font-semibold text-blue-700 hover:underline"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSstCategories([])}
                className="text-slate-500 hover:underline"
              >
                Clear
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {SST_CATEGORIES.map((cat) => (
              <label
                key={cat.id}
                className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 hover:bg-slate-100"
              >
                <input
                  type="checkbox"
                  checked={selectedSstCategories.includes(cat.id)}
                  onChange={() => {
                    if (!showSstResources) setShowSstResources(true);
                    toggleSstCategory(cat.id);
                  }}
                  className="h-3.5 w-3.5"
                />
                <SstIcon category={cat.id} size={16} />
                <span className="truncate">{cat.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
