"use client";

import L from "leaflet";
import { useMemo } from "react";
import { Marker, Polyline, Tooltip } from "react-leaflet";
import { useUi } from "@/store/ui";
import { MAP_COLORS } from "../colors";
import type { NetworkIndex } from "../useNetworkIndex";

const iconCache = new Map<number, L.DivIcon>();
function numberIcon(n: number) {
  let icon = iconCache.get(n);
  if (!icon) {
    icon = L.divIcon({ className: "", iconSize: [24, 24], iconAnchor: [12, 12], html: `<div class="draft-pin">${n}</div>` });
    iconCache.set(n, icon);
  }
  return icon;
}

export function DraftRouteLayer({ index }: { index: NetworkIndex }) {
  const mapMode = useUi((s) => s.mapMode);
  const draftStops = useUi((s) => s.draftStops);
  const renderer = useMemo(() => L.svg({ pane: "preview", padding: 0.3 }), []);
  if (mapMode !== "create-route" || draftStops.length === 0) return null;
  const points = draftStops
    .map((id) => index.stops.get(id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .map((s) => ({ name: s.name, position: [s.coordinates.lat, s.coordinates.lng] as [number, number] }));
  return (
    <>
      {points.length > 1 && (
        <Polyline
          positions={points.map((p) => p.position)}
          interactive={false}
          pathOptions={{ renderer, color: MAP_COLORS.warning, weight: 3, opacity: 0.9, dashArray: "6 8", lineCap: "round", className: "reroute-line" }}
        />
      )}
      {points.map((point, i) => (
        <Marker key={`${point.name}-${i}`} position={point.position} icon={numberIcon(i + 1)} zIndexOffset={800}>
          <Tooltip className="dk-tooltip" direction="top" offset={[0, -12]}>
            {i + 1}. {point.name}
          </Tooltip>
        </Marker>
      ))}
    </>
  );
}
