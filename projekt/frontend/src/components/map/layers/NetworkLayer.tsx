"use client";

import { Polyline } from "react-leaflet";
import { useUi } from "@/store/ui";
import { MAP_COLORS } from "../colors";
import type { NetworkIndex } from "../useNetworkIndex";

export function NetworkLayer({ index }: { index: NetworkIndex }) {
  const visible = useUi((s) => s.layers.network);
  const busesVisible = useUi((s) => s.layers.buses);
  const tramsVisible = useUi((s) => s.layers.trams);
  const dimmed = useUi((s) => s.previewRouteId !== null || s.mapMode !== "idle");
  if (!visible) return null;
  return (
    <>
      {busesVisible && (
        <Polyline
          pane="network"
          positions={index.roadLines}
          interactive={false}
          pathOptions={{ color: MAP_COLORS.bus, weight: 1.4, opacity: dimmed ? 0.1 : 0.2, lineCap: "round" }}
        />
      )}
      {tramsVisible && (
        <>
          <Polyline
            pane="network"
            positions={index.tramLines}
            interactive={false}
            pathOptions={{ color: MAP_COLORS.tram, weight: 6, opacity: dimmed ? 0.04 : 0.08, lineCap: "round" }}
          />
          <Polyline
            pane="network"
            positions={index.tramLines}
            interactive={false}
            pathOptions={{ color: MAP_COLORS.tram, weight: 2, opacity: dimmed ? 0.3 : 0.62, lineCap: "round" }}
          />
        </>
      )}
    </>
  );
}
