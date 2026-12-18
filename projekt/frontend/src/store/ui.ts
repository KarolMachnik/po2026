import { create } from "zustand";
import type { Coordinates, LeftPanelTab, ModalKey, RouteType } from "@/types/diskrak";

export type MapMode = "idle" | "build-stop" | "create-route";
export type NetworkSection = "preview" | "stop" | "line";

export type ContextTarget =
  | { kind: "vehicle"; id: string }
  | { kind: "stop"; id: string }
  | { kind: "incident"; id: string }
  | { kind: "map"; coordinates: Coordinates };

export interface ContextMenuState {
  x: number;
  y: number;
  target: ContextTarget;
}

export interface PendingStop {
  segmentId: string;
  coordinates: Coordinates;
  fromName: string;
  toName: string;
}

export interface LayerVisibility {
  trams: boolean;
  buses: boolean;
  stops: boolean;
  network: boolean;
}

interface UiState {
  leftTab: LeftPanelTab;
  leftOpen: boolean;
  rightOpen: boolean;
  modal: ModalKey | null;
  networkSection: NetworkSection;
  mapMode: MapMode;
  previewRouteId: string | null;
  highlightedRecommendationId: string | null;
  hoveredRecommendationId: string | null;
  selectedDriverId: string | null;
  focusVehicleId: string | null;
  pendingStop: PendingStop | null;
  draftStops: string[];
  draftRouteType: RouteType;
  flyTo: { coordinates: Coordinates; zoom: number; nonce: number } | null;
  fitBounds: { points: Coordinates[]; nonce: number } | null;
  layers: LayerVisibility;
  contextMenu: ContextMenuState | null;
  openContextMenu: (menu: ContextMenuState) => void;
  closeContextMenu: () => void;
  setLeftTab: (tab: LeftPanelTab) => void;
  toggleLeft: () => void;
  toggleRight: () => void;
  openModal: (modal: ModalKey | null) => void;
  setNetworkSection: (section: NetworkSection) => void;
  setMapMode: (mode: MapMode) => void;
  previewRoute: (routeId: string | null) => void;
  highlightRecommendation: (id: string | null) => void;
  hoverRecommendation: (id: string | null) => void;
  selectDriver: (id: string | null) => void;
  focusVehicle: (id: string | null) => void;
  setPendingStop: (stop: PendingStop | null) => void;
  addDraftStop: (stopId: string) => void;
  removeDraftStop: (index: number) => void;
  moveDraftStop: (index: number, direction: -1 | 1) => void;
  clearDraft: () => void;
  setDraftRouteType: (type: RouteType) => void;
  requestFlyTo: (coordinates: Coordinates, zoom?: number) => void;
  requestFitBounds: (points: Coordinates[]) => void;
  toggleLayer: (layer: keyof LayerVisibility) => void;
}

export const useUi = create<UiState>((set) => ({
  leftTab: "assistant",
  leftOpen: true,
  rightOpen: false,
  modal: null,
  networkSection: "preview",
  mapMode: "idle",
  previewRouteId: null,
  highlightedRecommendationId: null,
  hoveredRecommendationId: null,
  selectedDriverId: null,
  focusVehicleId: null,
  pendingStop: null,
  draftStops: [],
  draftRouteType: "TEMPORARY_REPLACEMENT",
  flyTo: null,
  fitBounds: null,
  layers: { trams: true, buses: true, stops: true, network: true },
  contextMenu: null,
  openContextMenu: (menu) => set({ contextMenu: menu, focusVehicleId: null }),
  closeContextMenu: () => set({ contextMenu: null }),
  setLeftTab: (tab) =>
    set((state) => ({
      leftTab: tab,
      leftOpen: true,
      mapMode: tab === "network" ? state.mapMode : "idle",
      selectedDriverId: tab === "drivers" ? state.selectedDriverId : null,
    })),
  toggleLeft: () => set((state) => ({ leftOpen: !state.leftOpen })),
  toggleRight: () => set((state) => ({ rightOpen: !state.rightOpen })),
  openModal: (modal) => set({ modal }),
  setNetworkSection: (section) =>
    set({
      networkSection: section,
      mapMode: section === "stop" ? "build-stop" : section === "line" ? "create-route" : "idle",
      pendingStop: null,
    }),
  setMapMode: (mode) => set({ mapMode: mode }),
  previewRoute: (routeId) => set({ previewRouteId: routeId }),
  highlightRecommendation: (id) => set({ highlightedRecommendationId: id }),
  hoverRecommendation: (id) => set({ hoveredRecommendationId: id }),
  selectDriver: (id) => set({ selectedDriverId: id }),
  focusVehicle: (id) => set({ focusVehicleId: id }),
  setPendingStop: (stop) => set({ pendingStop: stop }),
  addDraftStop: (stopId) =>
    set((state) =>
      state.draftStops[state.draftStops.length - 1] === stopId ? state : { draftStops: [...state.draftStops, stopId] },
    ),
  removeDraftStop: (index) => set((state) => ({ draftStops: state.draftStops.filter((_, i) => i !== index) })),
  moveDraftStop: (index, direction) =>
    set((state) => {
      const target = index + direction;
      if (target < 0 || target >= state.draftStops.length) return state;
      const next = [...state.draftStops];
      [next[index], next[target]] = [next[target], next[index]];
      return { draftStops: next };
    }),
  clearDraft: () => set({ draftStops: [] }),
  setDraftRouteType: (type) => set({ draftRouteType: type }),
  requestFlyTo: (coordinates, zoom = 15) => set({ flyTo: { coordinates, zoom, nonce: Date.now() } }),
  requestFitBounds: (points) => set({ fitBounds: { points, nonce: Date.now() } }),
  toggleLayer: (layer) => set((state) => ({ layers: { ...state.layers, [layer]: !state.layers[layer] } })),
}));
