"use client";

import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { CircleMarker, Polyline, Tooltip } from "react-leaflet";
import { useRoutePreview } from "@/lib/api";
import { useUi } from "@/store/ui";
import { MAP_COLORS } from "../colors";
import { coordKey, type NetworkIndex } from "../useNetworkIndex";

export function RoutePreviewLayer({ index }: { index: NetworkIndex }) {
  const routeId = useUi((s) => s.previewRouteId);
  const leftTab = useUi((s) => s.leftTab);
  const requestFitBounds = useUi((s) => s.requestFitBounds);
  const { data } = useRoutePreview(routeId, 6000);
  const renderer = useMemo(() => L.svg({ pane: "preview", padding: 0.3 }), []);
  const fittedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!data || fittedFor.current === data.routeId) return;
    fittedFor.current = data.routeId;
    requestFitBounds(data.polyline);
  }, [data, requestFitBounds]);

  useEffect(() => {
    if (!routeId) fittedFor.current = null;
  }, [routeId]);

  const stops = useMemo(() => {
    if (!data) return [];
    const byName = new Map<string, [number, number]>();
    for (const point of data.polyline) {
      const stop = index.byCoord.get(coordKey(point.lat, point.lng));
      if (stop && !byName.has(stop.name)) byName.set(stop.name, [point.lat, point.lng]);
    }
    return data.stopNames
      .map((name, i) => ({ name, position: byName.get(name), index: i }))
      .filter((s): s is { name: string; position: [number, number]; index: number } => Boolean(s.position));
  }, [data, index]);

  if (!data || leftTab !== "network") return null;
  const color = data.routeType === "PERMANENT_TRAM" ? MAP_COLORS.preview : MAP_COLORS.previewBus;
  const positions = data.polyline.map((p) => [p.lat, p.lng] as [number, number]);
  const bottlenecks = new Set(data.bottleneckStopNames);

  return (
    <>
      <Polyline positions={positions} interactive={false} pathOptions={{ renderer, color, weight: 16, opacity: 0.18, lineCap: "round", lineJoin: "round" }} />
      <Polyline positions={positions} interactive={false} pathOptions={{ renderer, color, weight: 5, opacity: 1, lineCap: "round", lineJoin: "round" }} />
      {stops.map((stop) => {
        const terminus = stop.index === 0 || stop.index === data.stopNames.length - 1;
        const warn = bottlenecks.has(stop.name);
        return (
          <CircleMarker
            key={`${stop.name}-${stop.index}`}
            center={stop.position}
            radius={terminus ? 7 : 4.5}
            pane="preview"
            pathOptions={{
              renderer,
              color: "#0b111a",
              weight: 2,
              fillColor: warn ? MAP_COLORS.incident : terminus ? color : "#e8f6fb",
              fillOpacity: 1,
            }}
          >
            <Tooltip className={terminus ? "dk-label" : "dk-tooltip"} permanent={terminus} direction="right" offset={[8, 0]}>
              {stop.name}
              {warn ? " · wąskie gardło" : ""}
            </Tooltip>
          </CircleMarker>
        );
      })}
    </>
  );
}
