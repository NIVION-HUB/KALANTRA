import type { EraRecord, EventRecord, ReadingLens } from "@/types/kalantra";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export interface TimelineCursor {
  year: number;
  month: number; // 1..12
}

/**
 * Converts a historical year (negative = BCE, positive = CE, no year 0)
 * into a continuous astronomical integer index where 1 BCE -> 0 and 1 CE -> 1.
 */
export function toContinuousYear(year: number): number {
  if (year === 0 || !Number.isInteger(year)) {
    throw new Error(`Invalid historical year (year 0 does not exist): ${year}`);
  }
  return year < 0 ? year + 1 : year;
}

/**
 * Inverse of toContinuousYear: converts continuous integer index back to BCE/CE year.
 */
export function fromContinuousYear(continuousYear: number): number {
  const rounded = Math.round(continuousYear);
  return rounded <= 0 ? rounded - 1 : rounded;
}

export function formatSingleYear(year: number): string {
  if (year <= -1_000_000) {
    const ma = (Math.abs(year) / 1_000_000).toFixed(2).replace(/\.?0+$/, "");
    return `c. ${ma} Ma BCE`;
  }
  if (year <= -100_000) {
    const ka = Math.round(Math.abs(year) / 1_000);
    return `c. ${ka} ka BCE`;
  }
  if (year < 0) {
    return `${Math.abs(year).toLocaleString("en-US")} BCE`;
  }
  return `${year} CE`;
}

export function formatHistoricalDate(
  year: number,
  month?: number | null,
  circaMin?: number | null,
  circaMax?: number | null
): string {
  if (circaMin != null && circaMax != null && circaMin !== circaMax) {
    if (circaMin <= -100_000 || circaMax <= -100_000) {
      return `${formatSingleYear(circaMin)} – ${formatSingleYear(circaMax)}`;
    }
    if (circaMin < 0 && circaMax < 0) {
      return `c. ${Math.abs(circaMin).toLocaleString("en-US")}–${Math.abs(circaMax).toLocaleString("en-US")} BCE`;
    }
    return `c. ${formatSingleYear(circaMin)} – ${formatSingleYear(circaMax)}`;
  }

  if (year > 0 && month != null && month >= 1 && month <= 12) {
    return `${MONTH_NAMES[month - 1]} ${year} CE`;
  }
  return formatSingleYear(year);
}

/**
 * Returns the active chronological bounds of an event under the selected Reading Lens.
 * If the reader follows a Perspective that proposes a distinct dating, that dating
 * positions the event while preserving the baseline dating for transparency.
 */
export function getEffectiveEventSpan(
  event: EventRecord,
  lens: ReadingLens
): {
  startYear: number;
  startMonth: number;
  endYear: number;
  endMonth: number;
  circaMinYear: number | null;
  circaMaxYear: number | null;
  overriddenByPerspective: string | null;
} {
  let startYear = event.startYear;
  let circaMinYear = event.circaMinYear ?? null;
  let circaMaxYear = event.circaMaxYear ?? null;
  let overriddenByPerspective: string | null = null;

  if (lens.mode === "perspective") {
    const matching = event.perspectives.find(
      (p) => p.groupSlug === lens.groupSlug && p.proposedStartYear != null
    );
    if (matching && matching.proposedStartYear != null) {
      startYear = matching.proposedStartYear;
      circaMinYear = matching.proposedCircaMinYear ?? null;
      circaMaxYear = matching.proposedCircaMaxYear ?? null;
      overriddenByPerspective = matching.heldByLabel;
    }
  }

  return {
    startYear,
    startMonth: event.startMonth ?? 1,
    endYear: event.endYear ?? startYear,
    endMonth: event.endMonth ?? event.startMonth ?? 12,
    circaMinYear,
    circaMaxYear,
    overriddenByPerspective,
  };
}

/**
 * Computes whether an event is visible at the current timeline cursor and its
 * atlas fade opacity [0.25..1.0]. Focused events and direct causal neighbors
 * always render at full opacity.
 */
export function computeEventVisibilityAndOpacity(
  event: EventRecord,
  cursor: TimelineCursor,
  eraFadeWindowYears: number,
  lens: ReadingLens,
  activeFocusIds: Set<number>
): { visible: boolean; opacity: number } {
  const span = getEffectiveEventSpan(event, lens);
  const cursorCont = toContinuousYear(cursor.year);
  const earliestPossibleCont = toContinuousYear(
    span.circaMinYear != null && span.circaMinYear < span.startYear
      ? span.circaMinYear
      : span.startYear
  );

  if (earliestPossibleCont > cursorCont) {
    return { visible: false, opacity: 0 };
  }

  if (
    earliestPossibleCont === cursorCont &&
    span.startYear > 0 &&
    span.startMonth > cursor.month
  ) {
    return { visible: false, opacity: 0 };
  }

  if (activeFocusIds.has(event.id)) {
    return { visible: true, opacity: 1 };
  }

  // Month-level fading for dense short-span periods (e.g. 1857-1858)
  if (eraFadeWindowYears <= 2 && span.endYear > 0 && cursor.year > 0) {
    const cursorTotalMonths = cursorCont * 12 + (cursor.month - 1);
    const eventEndTotalMonths =
      toContinuousYear(span.endYear) * 12 + (span.endMonth - 1);
    const ageMonths = Math.max(0, cursorTotalMonths - eventEndTotalMonths);
    return {
      visible: true,
      opacity: Math.max(0.25, Number((1 - ageMonths / 12).toFixed(3))),
    };
  }

  const endCont = toContinuousYear(
    span.circaMaxYear != null && span.circaMaxYear > span.endYear
      ? span.circaMaxYear
      : span.endYear
  );
  const ageYears = Math.max(0, cursorCont - endCont);
  const windowYears = Math.max(1, eraFadeWindowYears);

  return {
    visible: true,
    opacity: Math.max(0.25, Number((1 - ageYears / windowYears).toFixed(3))),
  };
}

/**
 * Piecewise multi-epoch mapping between normalized slider position t in [0..1]
 * and historical year across all eras (deep time ~2.0 Ma BCE up to present).
 * Inside Deep Prehistory (< -10,000), uses logarithmic interpolation so
 * Paleolithic, Mesolithic, and Neolithic periods remain comfortably scrubbable.
 */
export function sliderToYear(t: number, eras: EraRecord[]): { year: number; era: EraRecord } {
  const ordered = [...eras].sort((a, b) => a.displayOrder - b.displayOrder);
  if (ordered.length === 0) {
    throw new Error("At least one era is required for timeline mapping.");
  }

  const clamped = Math.min(1, Math.max(0, t));
  const segCount = ordered.length;
  const scaled = clamped * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = clamped === 1 ? 1 : scaled - idx;
  const era = ordered[idx]!;

  const startCont = toContinuousYear(era.startYear);
  const endCont = toContinuousYear(era.endYear);

  // Logarithmic scale for very deep prehistoric intervals (> 20,000 year span)
  if (endCont - startCont > 20_000 && era.startYear < -10_000) {
    const startMag = Math.abs(era.startYear);
    const endMag = Math.max(1, Math.abs(era.endYear));
    const logVal = Math.log10(startMag) * (1 - localT) + Math.log10(endMag) * localT;
    const rawNegYear = -Math.round(Math.pow(10, logVal));
    return {
      year: rawNegYear === 0 ? -1 : rawNegYear,
      era,
    };
  }

  const cont = Math.round(startCont + (endCont - startCont) * localT);
  return {
    year: fromContinuousYear(cont),
    era,
  };
}

export function yearToSlider(year: number, eras: EraRecord[]): number {
  const ordered = [...eras].sort((a, b) => a.displayOrder - b.displayOrder);
  if (ordered.length === 0) return 1;

  const targetCont = toContinuousYear(year);
  let matchIdx = ordered.findIndex(
    (e) =>
      targetCont >= toContinuousYear(e.startYear) &&
      targetCont <= toContinuousYear(e.endYear)
  );
  if (matchIdx === -1) {
    matchIdx = targetCont < toContinuousYear(ordered[0]!.startYear) ? 0 : ordered.length - 1;
  }

  const era = ordered[matchIdx]!;
  const startCont = toContinuousYear(era.startYear);
  const endCont = toContinuousYear(era.endYear);
  let localT = 0;

  if (endCont - startCont > 20_000 && era.startYear < -10_000 && year < 0) {
    const startMag = Math.abs(era.startYear);
    const endMag = Math.max(1, Math.abs(era.endYear));
    const mag = Math.min(startMag, Math.max(endMag, Math.abs(year)));
    const denom = Math.log10(startMag) - Math.log10(endMag);
    localT = denom === 0 ? 0 : (Math.log10(startMag) - Math.log10(mag)) / denom;
  } else {
    const span = Math.max(1, endCont - startCont);
    localT = Math.min(1, Math.max(0, (targetCont - startCont) / span));
  }

  return Math.min(1, Math.max(0, (matchIdx + localT) / ordered.length));
}
