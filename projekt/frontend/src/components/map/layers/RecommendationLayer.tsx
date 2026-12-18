"use client";

import L from "leaflet";
import { useMemo } from "react";
import { Polyline, Tooltip } from "react-leaflet";
import { useRecommendations } from "@/lib/api";
import { useUi } from "@/store/ui";
import { MAP_COLORS } from "../colors";

export function RecommendationLayer() {
  const { data } = useRecommendations();
  const hovered = useUi((s) => s.hoveredRecommendationId);
  const highlighted = useUi((s) => s.highlightedRecommendationId);
  const leftTab = useUi((s) => s.leftTab);
  const renderer = useMemo(() => L.svg({ pane: "preview", padding: 0.3 }), []);

  const shown = useMemo(() => {
    const pending = (data ?? []).filter((r) => r.status === "PENDING" && r.previewPolyline.length > 1);
    const focusId = hovered ?? highlighted;
    if (focusId) return pending.filter((r) => r.id === focusId);
    if (leftTab !== "assistant") return [];
    return [...pending].sort((a, b) => b.confidenceScore - a.confidenceScore).slice(0, 1);
  }, [data, hovered, highlighted, leftTab]);

  return (
    <>
      {shown.map((recommendation) => {
        const positions = recommendation.previewPolyline.map((p) => [p.lat, p.lng] as [number, number]);
        return (
          <Polyline key={recommendation.id} positions={positions} interactive={false} pathOptions={{ renderer, color: MAP_COLORS.reroute, weight: 14, opacity: 0.14, lineCap: "round" }} />
        );
      })}
      {shown.map((recommendation) => {
        const positions = recommendation.previewPolyline.map((p) => [p.lat, p.lng] as [number, number]);
        return (
          <Polyline
            key={`${recommendation.id}-core`}
            positions={positions}
            pathOptions={{ renderer, color: MAP_COLORS.reroute, weight: 4, opacity: 1, dashArray: "2 10", lineCap: "round", className: "reroute-line" }}
          >
            <Tooltip className="dk-label" permanent direction="top" offset={[0, -6]}>
              Plan AI
            </Tooltip>
          </Polyline>
        );
      })}
    </>
  );
}
