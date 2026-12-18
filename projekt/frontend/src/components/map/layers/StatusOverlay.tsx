"use client";

import L from "leaflet";
import { useMemo } from "react";
import { Polyline, Tooltip } from "react-leaflet";
import { useLive } from "@/store/live";
import { MAP_COLORS } from "../colors";
import { segmentPositions, type LatLngTuple, type NetworkIndex } from "../useNetworkIndex";

export function StatusOverlay({ index }: { index: NetworkIndex }) {
  const statuses = useLive((s) => s.telemetry?.segmentStatuses);
  const renderer = useMemo(() => L.svg({ pane: "status", padding: 0.3 }), []);

  const groups = useMemo(() => {
    const blocked: LatLngTuple[][] = [];
    const unpowered: LatLngTuple[][] = [];
    const congested: { positions: LatLngTuple[]; factor: number }[] = [];
    const seen = new Set<string>();
    for (const status of statuses ?? []) {
      const positions = segmentPositions(index, status.id);
      if (!positions) continue;
      const key = [positions[0].join(), positions[1].join()].sort().join("|") + (status.blocked ? "b" : status.hasPowerSupply ? "c" : "p");
      if (seen.has(key)) continue;
      seen.add(key);
      if (status.blocked) blocked.push(positions);
      else if (!status.hasPowerSupply) unpowered.push(positions);
      else congested.push({ positions, factor: status.congestionFactor });
    }
    return { blocked, unpowered, congested };
  }, [statuses, index]);

  return (
    <>
      {groups.congested.map((c, i) => (
        <Polyline
          key={`c${i}`}
          positions={c.positions}
          pathOptions={{
            renderer,
            color: MAP_COLORS.congestion,
            weight: 4 + Math.min(4, c.factor),
            opacity: Math.min(0.85, 0.25 + c.factor / 6),
            lineCap: "round",
          }}
        >
          <Tooltip className="dk-tooltip" sticky>
            Korek ×{c.factor.toFixed(1).replace(".", ",")}
          </Tooltip>
        </Polyline>
      ))}
      {groups.unpowered.length > 0 && (
        <>
          <Polyline positions={groups.unpowered} pathOptions={{ renderer, color: MAP_COLORS.power, weight: 10, opacity: 0.16, lineCap: "round" }} interactive={false} />
          <Polyline
            positions={groups.unpowered}
            pathOptions={{ renderer, color: MAP_COLORS.power, weight: 3.5, opacity: 0.95, dashArray: "2 8", lineCap: "round", className: "blocked-line" }}
          >
            <Tooltip className="dk-tooltip" sticky>
              Brak napięcia w sieci trakcyjnej
            </Tooltip>
          </Polyline>
        </>
      )}
      {groups.blocked.length > 0 && (
        <>
          <Polyline positions={groups.blocked} pathOptions={{ renderer, color: MAP_COLORS.incident, weight: 16, opacity: 0.22, lineCap: "round" }} interactive={false} />
          <Polyline
            positions={groups.blocked}
            pathOptions={{ renderer, color: MAP_COLORS.incident, weight: 6, opacity: 0.95, dashArray: "10 6", lineCap: "butt", className: "blocked-line" }}
          >
            <Tooltip className="dk-tooltip" sticky>
              Torowisko zablokowane
            </Tooltip>
          </Polyline>
        </>
      )}
    </>
  );
}
