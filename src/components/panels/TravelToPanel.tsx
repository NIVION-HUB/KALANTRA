"use client";

import { ChevronDown, ChevronUp, Search } from "lucide-react";
import {
  formatHistoricalDate,
  sliderToYear,
  yearToSlider,
} from "@/lib/chronology/fade";
import { useAtlasStore } from "@/store/useAtlasStore";
import type { CountrySlot, EraRecord } from "@/types/kalantra";

interface TravelToPanelProps {
  eras: EraRecord[];
  countries: CountrySlot[];
}

export function TravelToPanel({ eras, countries }: TravelToPanelProps) {
  const {
    countryScope,
    cursorYear,
    cursorMonth,
    granularity,
    searchQuery,
    setCountryScope,
    setCursor,
    setGranularity,
    setSearchQuery,
  } = useAtlasStore();

  const sliderVal = yearToSlider(cursorYear, eras);
  const activeEra = eras.find(
    (e) => cursorYear >= e.startYear && cursorYear <= e.endYear
  );

  const stepYear = (dir: 1 | -1) => {
    if (granularity === "month" && cursorYear > 0) {
      let nextMonth = cursorMonth + dir;
      let nextYear = cursorYear;
      if (nextMonth > 12) {
        nextMonth = 1;
        nextYear += 1;
      } else if (nextMonth < 1) {
        nextMonth = 12;
        nextYear -= 1;
      }
      setCursor(nextYear === 0 ? (dir > 0 ? 1 : -1) : nextYear, nextMonth);
      return;
    }

    const delta =
      granularity === "deep_time"
        ? 50_000
        : granularity === "century"
          ? 100
          : 1;
    let nextYear = cursorYear + dir * delta;
    if (nextYear === 0) nextYear = dir > 0 ? 1 : -1;
    setCursor(nextYear, cursorMonth);
  };

  return (
    <aside
      aria-label="Travel to period and search"
      className="atlas-card flex w-full flex-col gap-3 rounded-lg p-3.5 text-ink lg:w-64"
    >
      <div className="flex items-center justify-between border-b border-atlas-border pb-2">
        <h2 className="font-display text-sm font-bold tracking-wider uppercase text-ink">
          Travel to...
        </h2>
        <span className="text-[11px] text-ink-muted">~2 Ma – 2026</span>
      </div>

      {/* Search */}
      <label className="relative block">
        <span className="sr-only">Search events, places, or sources</span>
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search events, sites, sources..."
          className="w-full rounded border border-atlas-border bg-parchment/40 py-1.5 pl-8 pr-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-oxblood focus:outline-none"
        />
      </label>

      {/* Country Slot Selector (India Active + Global Slots Visible) */}
      <div>
        <label
          htmlFor="country-slot"
          className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted"
        >
          Region / Country Slot
        </label>
        <select
          id="country-slot"
          value={countryScope}
          onChange={(e) => setCountryScope(e.target.value)}
          className="w-full rounded border border-atlas-border bg-parchment/30 px-2 py-1.5 text-sm text-ink focus:border-oxblood focus:outline-none"
        >
          {countries.map((c) => (
            <option key={c.code} value={c.code} disabled={!c.enabledInUi}>
              {c.name} {c.enabledInUi ? "" : "(Slot Ready)"}
            </option>
          ))}
        </select>
      </div>

      {/* Era Jump Presets across all 8 Indian Epochs */}
      <div>
        <label
          htmlFor="era-jump"
          className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted"
        >
          Jump to Indian Era
        </label>
        <select
          id="era-jump"
          value={activeEra?.slug ?? ""}
          onChange={(e) => {
            const target = eras.find((er) => er.slug === e.target.value);
            if (!target) return;
            const jumpYear = target.slug === "colonial-freedom-struggle" ? 1858 : target.endYear;
            setGranularity(
              target.defaultGranularity === "deep_time"
                ? "deep_time"
                : target.defaultGranularity === "century"
                  ? "century"
                  : "year"
            );
            setCursor(jumpYear, 12, target.slug);
          }}
          className="w-full rounded border border-atlas-border bg-parchment/30 px-2 py-1.5 text-sm text-ink focus:border-oxblood focus:outline-none"
        >
          <option value="" disabled>
            Select macro-era...
          </option>
          {eras.map((era) => (
            <option key={era.id} value={era.slug}>
              {era.displayOrder}. {era.title}
            </option>
          ))}
        </select>
      </div>

      {/* Granularity Switcher */}
      <div className="grid grid-cols-4 gap-1 rounded border border-atlas-border bg-parchment/30 p-1 text-[11px]">
        {(["deep_time", "century", "year", "month"] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGranularity(g)}
            className={`rounded px-1 py-1 font-medium capitalize transition ${
              granularity === g
                ? "bg-oxblood text-panel"
                : "text-ink-muted hover:bg-parchment"
            }`}
          >
            {g === "deep_time" ? "Ma/ka" : g}
          </button>
        ))}
      </div>

      {/* Piecewise Deep-Time to Modern Scrubber */}
      <div className="flex items-center justify-between gap-2 rounded border border-atlas-border bg-parchment/30 p-2.5">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            aria-label="Step forward in time"
            onClick={() => stepYear(1)}
            className="flex h-7 w-7 items-center justify-center rounded border border-atlas-border bg-panel hover:bg-parchment"
          >
            <ChevronUp className="h-4 w-4 text-ink" />
          </button>
          <button
            type="button"
            aria-label="Step backward in time"
            onClick={() => stepYear(-1)}
            className="flex h-7 w-7 items-center justify-center rounded border border-atlas-border bg-panel hover:bg-parchment"
          >
            <ChevronDown className="h-4 w-4 text-ink" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-1">
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-semibold text-oxblood">
              {formatHistoricalDate(cursorYear, granularity === "month" ? cursorMonth : null)}
            </span>
            <span className="text-[10px] text-ink-muted">Scrubber</span>
          </div>
          <input
            type="range"
            aria-label="Historical timeline scrubber from earliest known prehistory to present"
            min={0}
            max={1}
            step={0.002}
            value={sliderVal}
            onChange={(e) => {
              const t = Number(e.target.value);
              const mapped = sliderToYear(t, eras);
              setCursor(mapped.year, 12, mapped.era.slug);
            }}
            className="h-2 w-full cursor-pointer accent-oxblood"
          />
          <div className="flex justify-between text-[10px] text-ink-muted">
            <span>~2 Ma BCE</span>
            <span>300 BCE</span>
            <span>1857</span>
            <span>2026</span>
          </div>
        </div>
      </div>

      {/* Quick Focus Shortcut for 1857-1858 dense month mode */}
      <button
        type="button"
        onClick={() => {
          setGranularity("month");
          setCursor(1858, 8, "colonial-freedom-struggle");
        }}
        className="rounded border border-atlas-border bg-parchment/50 px-2.5 py-1.5 text-xs font-medium text-ink hover:border-oxblood hover:text-oxblood"
      >
        Zoom to 1857–1858 (Month Mode)
      </button>
    </aside>
  );
}
