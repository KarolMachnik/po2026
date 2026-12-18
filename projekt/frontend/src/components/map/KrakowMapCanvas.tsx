"use client";

import "leaflet/dist/leaflet.css";
import { MapContainer, Pane } from "react-leaflet";
import { useUi } from "@/store/ui";
import { BuildStopLayer } from "./layers/BuildStopLayer";
import { DraftRouteLayer } from "./layers/DraftRouteLayer";
import { IncidentLayer } from "./layers/IncidentLayer";
import { MapController } from "./layers/MapController";
import { NetworkLayer } from "./layers/NetworkLayer";
import { RecommendationLayer } from "./layers/RecommendationLayer";
import { RoutePreviewLayer } from "./layers/RoutePreviewLayer";
import { StatusOverlay } from "./layers/StatusOverlay";
import { StopsLayer } from "./layers/StopsLayer";
import { VehiclesLayer } from "./layers/VehiclesLayer";
import { useNetworkIndex } from "./useNetworkIndex";
import { BaseTiles } from "./layers/BaseTiles";

const KRAKOW_CENTER: [number, number] = [50.0647, 19.945];

export default function KrakowMapCanvas() {
  const index = useNetworkIndex();
  const mapMode = useUi((s) => s.mapMode);

  return (
    <MapContainer
      center={KRAKOW_CENTER}
      zoom={13}
      minZoom={11}
      maxZoom={18}
      zoomControl={false}
      preferCanvas
      className={`h-full w-full ${mapMode === "build-stop" ? "map-mode-build" : ""}`}
      attributionControl={false}
    >
      <BaseTiles />
      <Pane name="network" style={{ zIndex: 350 }} />
      <Pane name="status" style={{ zIndex: 380 }} />
      <Pane name="preview" style={{ zIndex: 410 }} />
      <Pane name="stops" style={{ zIndex: 430 }} />
      <Pane name="interaction" style={{ zIndex: 450 }} />
      {index && (
        <>
          <NetworkLayer index={index} />
          <StatusOverlay index={index} />
          <RoutePreviewLayer index={index} />
          <RecommendationLayer />
          <StopsLayer index={index} />
          <BuildStopLayer index={index} />
          <DraftRouteLayer index={index} />
          <IncidentLayer index={index} />
        </>
      )}
      <VehiclesLayer />
      <MapController />
    </MapContainer>
  );
}
