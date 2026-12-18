"use client";

import L from "leaflet";
import { CircleMarker, Marker, Tooltip } from "react-leaflet";
import { SEVERITY_LABEL } from "@/lib/labels";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import { MAP_COLORS } from "../colors";
import type { NetworkIndex } from "../useNetworkIndex";

const incidentIcon = L.divIcon({
  className: "",
  iconSize: [44, 44],
  iconAnchor: [22, 22],
  html: `<div class="incident-pin"><div class="incident-pin__core"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg></div></div>`,
});

export function IncidentLayer({ index }: { index: NetworkIndex }) {
  const incidents = useLive((s) => s.telemetry?.activeIncidents);
  const requestFlyTo = useUi((s) => s.requestFlyTo);
  if (!incidents || incidents.length === 0) return null;
  return (
    <>
      {incidents.map((incident) => (
        <Marker
          key={incident.id}
          position={[incident.epicenter.lat, incident.epicenter.lng]}
          icon={incidentIcon}
          zIndexOffset={1000}
          eventHandlers={{
            click: () => requestFlyTo(incident.epicenter, 16),
            contextmenu: (event) => {
              event.originalEvent.preventDefault();
              L.DomEvent.stopPropagation(event);
              useUi.getState().openContextMenu({ x: event.originalEvent.clientX, y: event.originalEvent.clientY, target: { kind: "incident", id: incident.id } });
            },
          }}
        >
          <Tooltip className="dk-tooltip" direction="top" offset={[0, -20]}>
            <strong>{incident.title}</strong> · {SEVERITY_LABEL[incident.severity]}
            <br />
            {incident.effects.map((e) => e.description).join(" · ")}
          </Tooltip>
        </Marker>
      ))}
      {incidents.flatMap((incident) =>
        incident.affectedStopIds.map((stopId) => {
          const stop = index.stops.get(stopId);
          if (!stop) return null;
          return (
            <CircleMarker
              key={`${incident.id}-${stopId}`}
              center={[stop.coordinates.lat, stop.coordinates.lng]}
              radius={14}
              pane="status"
              pathOptions={{ color: MAP_COLORS.warning, weight: 2, fillColor: MAP_COLORS.warning, fillOpacity: 0.18, dashArray: "3 4" }}
            >
              <Tooltip className="dk-tooltip" direction="top">
                Tłum pasażerów: {stop.name}
              </Tooltip>
            </CircleMarker>
          );
        }),
      )}
    </>
  );
}
