"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import type { VehicleTelemetryDTO } from "@/types/diskrak";

interface Entry {
  marker: L.Marker;
  iconKey: string;
}

function variant(vehicle: VehicleTelemetryDTO) {
  if (vehicle.category === "TRAM") return "tram";
  if (vehicle.category === "DIESEL_BUS") return "diesel";
  return "bus";
}

function iconKey(vehicle: VehicleTelemetryDTO, focused: boolean, dim: boolean) {
  return `${variant(vehicle)}|${vehicle.state}|${vehicle.lineNumber ?? ""}|${focused ? 1 : 0}|${dim ? 1 : 0}`;
}

function buildIcon(vehicle: VehicleTelemetryDTO, focused: boolean, dim: boolean) {
  const kind = variant(vehicle);
  const classes = [
    "vehicle-pin",
    `vehicle-pin--${kind}`,
    vehicle.state === "DELAYED" ? "vehicle-pin--delayed" : "",
    vehicle.state === "BROKEN_DOWN" ? "vehicle-pin--broken" : "",
    vehicle.state === "CHARGING" ? "vehicle-pin--charging" : "",
    focused ? "vehicle-pin--focus" : "",
    dim ? "vehicle-pin--dim" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const color = kind === "tram" ? "var(--tram)" : kind === "diesel" ? "var(--diesel)" : "var(--bus)";
  const label = vehicle.lineNumber ?? "–";
  return L.divIcon({
    className: "vehicle-marker",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    html: `<div class="${classes}" style="--pin-color:${color}"><div class="vehicle-pin__heading"></div><div class="vehicle-pin__body">${label}</div></div>`,
  });
}

function applyHeading(marker: L.Marker, heading: number) {
  const element = marker.getElement()?.querySelector<HTMLElement>(".vehicle-pin__heading");
  if (element) element.style.transform = `rotate(${heading}deg)`;
}

export function VehiclesLayer() {
  const map = useMap();
  const entries = useRef(new Map<string, Entry>());
  const vehicles = useLive((s) => s.telemetry?.vehicles);
  const showTrams = useUi((s) => s.layers.trams);
  const showBuses = useUi((s) => s.layers.buses);
  const focusVehicleId = useUi((s) => s.focusVehicleId);
  const focusVehicle = useUi((s) => s.focusVehicle);
  const previewRouteId = useUi((s) => s.previewRouteId);
  const leftTab = useUi((s) => s.leftTab);

  useEffect(() => {
    const current = entries.current;
    const seen = new Set<string>();
    for (const vehicle of vehicles ?? []) {
      if (vehicle.state === "IN_DEPOT_RESERVE") continue;
      if (vehicle.category === "TRAM" ? !showTrams : !showBuses) continue;
      seen.add(vehicle.id);
      const focused = vehicle.id === focusVehicleId;
      const dim = leftTab === "network" && previewRouteId !== null && vehicle.routeId !== previewRouteId;
      const key = iconKey(vehicle, focused, dim);
      const latLng: L.LatLngExpression = [vehicle.position.lat, vehicle.position.lng];
      let entry = current.get(vehicle.id);
      if (!entry) {
        const marker = L.marker(latLng, { icon: buildIcon(vehicle, focused, dim), keyboard: false, riseOnHover: true });
        marker.on("click", () => focusVehicle(vehicle.id));
        marker.on("contextmenu", (event) => {
          event.originalEvent.preventDefault();
          L.DomEvent.stopPropagation(event);
          useUi.getState().openContextMenu({ x: event.originalEvent.clientX, y: event.originalEvent.clientY, target: { kind: "vehicle", id: vehicle.id } });
        });
        marker.bindTooltip("", { className: "dk-tooltip", direction: "top", offset: [0, -14] });
        marker.addTo(map);
        entry = { marker, iconKey: key };
        current.set(vehicle.id, entry);
      } else {
        entry.marker.setLatLng(latLng);
        if (entry.iconKey !== key) {
          entry.marker.setIcon(buildIcon(vehicle, focused, dim));
          entry.iconKey = key;
        }
      }
      entry.marker.setZIndexOffset(focused ? 2000 : vehicle.state === "BROKEN_DOWN" ? 900 : 0);
      entry.marker.setTooltipContent(
        `<strong>${vehicle.sideNumber}</strong> · linia ${vehicle.lineNumber ?? "—"}<br/>${vehicle.modelName} · ${vehicle.passengers}/${vehicle.capacity} pas.${vehicle.delayMinutes >= 1 ? ` · +${Math.round(vehicle.delayMinutes)} min` : ""}`,
      );
      applyHeading(entry.marker, vehicle.headingDeg);
    }
    for (const [id, entry] of current) {
      if (!seen.has(id)) {
        entry.marker.remove();
        current.delete(id);
      }
    }
  }, [vehicles, map, showTrams, showBuses, focusVehicleId, focusVehicle, previewRouteId, leftTab]);

  useEffect(() => {
    const current = entries.current;
    return () => {
      for (const entry of current.values()) entry.marker.remove();
      current.clear();
    };
  }, []);

  return null;
}
