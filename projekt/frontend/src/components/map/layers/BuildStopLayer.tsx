"use client";

import L from "leaflet";
import { useEffect, useMemo } from "react";
import { Marker, Tooltip, useMap } from "react-leaflet";
import { useUi } from "@/store/ui";
import { MAP_COLORS } from "../colors";
import type { NetworkIndex } from "../useNetworkIndex";

const pendingIcon = L.divIcon({ className: "", iconSize: [22, 22], iconAnchor: [11, 11], html: '<div class="new-stop-pin"></div>' });

function projectOnSegment(point: L.LatLng, a: L.LatLng, b: L.LatLng) {
  const dx = b.lng - a.lng;
  const dy = b.lat - a.lat;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared > 0 ? Math.max(0.15, Math.min(0.85, ((point.lng - a.lng) * dx + (point.lat - a.lat) * dy) / lengthSquared)) : 0.5;
  return { lat: a.lat + dy * t, lng: a.lng + dx * t };
}

export function BuildStopLayer({ index }: { index: NetworkIndex }) {
  const map = useMap();
  const mapMode = useUi((s) => s.mapMode);
  const pendingStop = useUi((s) => s.pendingStop);
  const setPendingStop = useUi((s) => s.setPendingStop);
  const active = mapMode === "build-stop";
  const renderer = useMemo(() => L.canvas({ pane: "interaction", tolerance: 6 }), []);

  useEffect(() => {
    if (!active) return;
    const group = L.layerGroup();
    for (const pair of index.pairs) {
      const tram = pair.types.has("TRAM_TRACK");
      const base: L.PolylineOptions = {
        renderer,
        color: tram ? MAP_COLORS.tram : MAP_COLORS.bus,
        weight: 4,
        opacity: tram ? 0.55 : 0.4,
        lineCap: "round",
        className: "segment-hit",
      };
      const line = L.polyline(pair.positions, base);
      line.on("mouseover", () => line.setStyle({ weight: 9, opacity: 1, color: MAP_COLORS.reroute }));
      line.on("mouseout", () => line.setStyle(base));
      line.on("click", (event: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(event);
        const a = L.latLng(pair.positions[0]);
        const b = L.latLng(pair.positions[1]);
        const from = index.stops.get(pair.fromId);
        const to = index.stops.get(pair.toId);
        setPendingStop({
          segmentId: pair.segmentIds[0],
          coordinates: projectOnSegment(event.latlng, a, b),
          fromName: from?.name ?? "?",
          toName: to?.name ?? "?",
        });
      });
      line.bindTooltip(`${index.stops.get(pair.fromId)?.name ?? "?"} → ${index.stops.get(pair.toId)?.name ?? "?"}`, {
        className: "dk-tooltip",
        sticky: true,
      });
      group.addLayer(line);
    }
    group.addTo(map);
    return () => {
      group.remove();
    };
  }, [active, index, map, renderer, setPendingStop]);

  if (!active || !pendingStop) return null;
  return (
    <Marker position={[pendingStop.coordinates.lat, pendingStop.coordinates.lng]} icon={pendingIcon}>
      <Tooltip className="dk-label" permanent direction="top" offset={[0, -12]}>
        Nowy przystanek
      </Tooltip>
    </Marker>
  );
}
