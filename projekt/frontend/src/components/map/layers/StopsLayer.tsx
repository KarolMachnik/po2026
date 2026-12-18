"use client";

import L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { CircleMarker, Marker, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { useUi } from "@/store/ui";
import { MAP_COLORS } from "../colors";
import type { NetworkIndex } from "../useNetworkIndex";

const depotIcon = L.divIcon({
  className: "",
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  html: `<div style="display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:#141c27;border:1.5px solid #6b7c93;color:#c9d6e5"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z"/><path d="M6 18h12"/><path d="M6 14h12"/><rect width="12" height="12" x="6" y="10"/></svg></div>`,
});

function useZoom() {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  return zoom;
}

export function StopsLayer({ index }: { index: NetworkIndex }) {
  const zoom = useZoom();
  const visible = useUi((s) => s.layers.stops);
  const mapMode = useUi((s) => s.mapMode);
  const addDraftStop = useUi((s) => s.addDraftStop);
  const draftStops = useUi((s) => s.draftStops);
  const creating = mapMode === "create-route";
  const showAll = (visible && zoom >= 15) || (creating && zoom >= 13);
  const draftSet = useMemo(() => new Set(draftStops), [draftStops]);
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    if (!creating) setHovered(null);
  }, [creating]);

  const stops = useMemo(() => [...index.stops.values()].filter((s) => !s.depot), [index]);
  const custom = useMemo(() => stops.filter((s) => s.customBuilt), [stops]);

  return (
    <>
      {showAll &&
        stops.map((stop) => {
          const selected = draftSet.has(stop.id);
          return (
            <CircleMarker
              key={stop.id}
              center={[stop.coordinates.lat, stop.coordinates.lng]}
              radius={creating ? (hovered === stop.id ? 7 : 4.5) : stop.terminalLoop ? 4 : 2.8}
              pane="stops"
              bubblingMouseEvents={false}
              pathOptions={{
                color: creating ? (selected ? MAP_COLORS.warning : MAP_COLORS.stopStroke) : MAP_COLORS.stopStroke,
                weight: creating ? 2 : 1,
                fillColor: selected ? MAP_COLORS.warning : stop.customBuilt ? MAP_COLORS.custom : MAP_COLORS.stop,
                fillOpacity: creating ? 0.95 : 0.8,
              }}
              eventHandlers={{
                contextmenu: (event) => {
                  event.originalEvent.preventDefault();
                  L.DomEvent.stopPropagation(event);
                  useUi.getState().openContextMenu({ x: event.originalEvent.clientX, y: event.originalEvent.clientY, target: { kind: "stop", id: stop.id } });
                },
                ...(creating
                  ? {
                      click: () => addDraftStop(stop.id),
                      mouseover: () => setHovered(stop.id),
                      mouseout: () => setHovered((h) => (h === stop.id ? null : h)),
                    }
                  : {}),
              }}
            >
              <Tooltip className="dk-tooltip" direction="top" offset={[0, -6]}>
                {stop.name}
                {stop.pantographCharger ? " · ładowarka" : ""}
                {stop.terminalLoop ? " · pętla" : ""}
              </Tooltip>
            </CircleMarker>
          );
        })}
      {!showAll &&
        custom.map((stop) => (
          <CircleMarker
            key={stop.id}
            center={[stop.coordinates.lat, stop.coordinates.lng]}
            radius={6}
            pane="stops"
            pathOptions={{ color: MAP_COLORS.stopStroke, weight: 2, fillColor: MAP_COLORS.custom, fillOpacity: 1 }}
          >
            <Tooltip className="dk-tooltip" direction="top" offset={[0, -6]}>
              {stop.name} · nowy przystanek
            </Tooltip>
          </CircleMarker>
        ))}
      {index.depots.map((depot) => (
        <Marker key={depot.id} position={[depot.coordinates.lat, depot.coordinates.lng]} icon={depotIcon}>
          <Tooltip className="dk-tooltip" direction="top" offset={[0, -12]}>
            {depot.name} · pojemność {depot.depotCapacity}
          </Tooltip>
        </Marker>
      ))}
    </>
  );
}
