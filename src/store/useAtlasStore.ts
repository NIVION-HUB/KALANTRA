import { create } from "zustand";
import { ALL_SST_CATEGORY_IDS } from "@/lib/scrapers/sstCategories";
import type { ReadingLens } from "@/types/kalantra";
import type { SstCategoryId } from "@/types/resources";

export interface DisplayToggles {
  events: boolean;
  persons: boolean;
  realms: boolean;
  media: boolean;
  causalArcs: boolean;
  contestedOnly: boolean;
}

export type BasemapMode = "satellite" | "physical" | "atlas";
export type FlatMapLayer = "streets" | "satellite";

interface AtlasState {
  countryScope: string;
  selectedEraSlug: string | null;
  cursorYear: number;
  cursorMonth: number;
  granularity: "deep_time" | "century" | "year" | "month";
  globeEnabled: boolean;
  flatMapLayer: FlatMapLayer;
  basemapMode: BasemapMode;
  terrain3D: boolean;
  readingLens: ReadingLens;
  selectedEventId: number | null;
  selectedLinkId: number | null;
  selectedResourceId: string | null;
  removedEventIds: number[];
  searchQuery: string;
  resourceSearchQuery: string;
  showSstResources: boolean;
  selectedSstCategories: SstCategoryId[];
  sstFocusYear: number;
  listViewOpen: boolean;
  displayToggles: DisplayToggles;

  setCountryScope: (code: string) => void;
  setCursor: (year: number, month?: number, eraSlug?: string | null) => void;
  setGranularity: (g: "deep_time" | "century" | "year" | "month") => void;
  setGlobeEnabled: (enabled: boolean) => void;
  setFlatMapLayer: (layer: FlatMapLayer) => void;
  setBasemapMode: (mode: BasemapMode) => void;
  setTerrain3D: (enabled: boolean) => void;
  setReadingLens: (lens: ReadingLens) => void;
  selectEvent: (id: number | null) => void;
  selectLink: (id: number | null) => void;
  selectResource: (id: string | null) => void;
  toggleRemoveCause: (eventId: number) => void;
  clearRemovedCauses: () => void;
  setSearchQuery: (q: string) => void;
  setResourceSearchQuery: (q: string) => void;
  setShowSstResources: (show: boolean) => void;
  toggleSstCategory: (id: SstCategoryId) => void;
  setSstCategories: (ids: SstCategoryId[]) => void;
  setListViewOpen: (open: boolean) => void;
  toggleDisplayLayer: (key: keyof DisplayToggles) => void;
}

export const useAtlasStore = create<AtlasState>((set) => ({
  countryScope: "IN",
  selectedEraSlug: null,
  cursorYear: 1858,
  cursorMonth: 12,
  granularity: "year",
  globeEnabled: true,
  flatMapLayer: "streets",
  basemapMode: "satellite",
  terrain3D: true,
  readingLens: { mode: "all_perspectives" },
  selectedEventId: null,
  selectedLinkId: null,
  selectedResourceId: null,
  removedEventIds: [],
  searchQuery: "",
  resourceSearchQuery: "",
  showSstResources: true,
  selectedSstCategories: ALL_SST_CATEGORY_IDS,
  sstFocusYear: 2026,
  listViewOpen: false,
  displayToggles: {
    events: true,
    persons: true,
    realms: true,
    media: false,
    causalArcs: true,
    contestedOnly: false,
  },

  setCountryScope: (countryScope) => set({ countryScope }),
  setCursor: (cursorYear, cursorMonth = 12, eraSlug = null) =>
    set({
      cursorYear: cursorYear === 0 ? 1 : cursorYear,
      cursorMonth,
      selectedEraSlug: eraSlug,
    }),
  setGranularity: (granularity) => set({ granularity }),
  setGlobeEnabled: (globeEnabled) => set({ globeEnabled }),
  setFlatMapLayer: (flatMapLayer) => set({ flatMapLayer }),
  setBasemapMode: (basemapMode) => set({ basemapMode }),
  setTerrain3D: (terrain3D) => set({ terrain3D }),
  setReadingLens: (readingLens) => set({ readingLens }),
  selectEvent: (selectedEventId) =>
    set((state) => ({
      selectedEventId,
      selectedLinkId: null,
      selectedResourceId:
        selectedEventId != null ? null : state.selectedResourceId,
    })),
  selectLink: (selectedLinkId) =>
    set((state) => ({
      selectedLinkId,
      selectedResourceId:
        selectedLinkId != null ? null : state.selectedResourceId,
    })),
  selectResource: (selectedResourceId) =>
    set((state) => ({
      selectedResourceId,
      selectedEventId: selectedResourceId != null ? null : state.selectedEventId,
      selectedLinkId: selectedResourceId != null ? null : state.selectedLinkId,
    })),
  toggleRemoveCause: (eventId) =>
    set((state) => {
      const exists = state.removedEventIds.includes(eventId);
      return {
        removedEventIds: exists
          ? state.removedEventIds.filter((id) => id !== eventId)
          : [...state.removedEventIds, eventId],
      };
    }),
  clearRemovedCauses: () => set({ removedEventIds: [] }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setResourceSearchQuery: (resourceSearchQuery) => set({ resourceSearchQuery }),
  setShowSstResources: (showSstResources) => set({ showSstResources }),
  toggleSstCategory: (id) =>
    set((state) => {
      const exists = state.selectedSstCategories.includes(id);
      return {
        selectedSstCategories: exists
          ? state.selectedSstCategories.filter((c) => c !== id)
          : [...state.selectedSstCategories, id],
      };
    }),
  setSstCategories: (selectedSstCategories) => set({ selectedSstCategories }),
  setListViewOpen: (listViewOpen) => set({ listViewOpen }),
  toggleDisplayLayer: (key) =>
    set((state) => ({
      displayToggles: {
        ...state.displayToggles,
        [key]: !state.displayToggles[key],
      },
    })),
}));
