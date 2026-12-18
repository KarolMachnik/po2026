"use client";

import L from "leaflet";
import { useEffect } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { useUi } from "@/store/ui";

export function mapPadding() {
  const ui = useUi.getState();
  const left = 12 + 56 + 12 + (ui.leftOpen ? 396 : 0) + 24;
  const right = 12 + (ui.rightOpen ? 356 : 0) + 24;
  return { topLeft: L.point(left, 72), bottomRight: L.point(right, 80) };
}

export function MapController() {
  const map = useMap();
  const flyTo = useUi((s) => s.flyTo);
  const fitBounds = useUi((s) => s.fitBounds);
  const mapMode = useUi((s) => s.mapMode);
  const focusVehicle = useUi((s) => s.focusVehicle);
  const openContextMenu = useUi((s) => s.openContextMenu);

  useMapEvents({
    click: () => {
      if (mapMode === "idle") focusVehicle(null);
    },
    contextmenu: (event) => {
      event.originalEvent.preventDefault();
      openContextMenu({
        x: event.originalEvent.clientX,
        y: event.originalEvent.clientY,
        target: { kind: "map", coordinates: { lat: event.latlng.lat, lng: event.latlng.lng } },
      });
    },
  });

  useEffect(() => {
    const onZoom = (event: Event) => {
      const delta = (event as CustomEvent<number>).detail;
      if (delta > 0) map.zoomIn();
      else map.zoomOut();
    };
    window.addEventListener("diskrak:zoom", onZoom);
    return () => window.removeEventListener("diskrak:zoom", onZoom);
  }, [map]);

  useEffect(() => {
    if (!flyTo) return;
    const { topLeft, bottomRight } = mapPadding();
    const target = map.project([flyTo.coordinates.lat, flyTo.coordinates.lng], flyTo.zoom);
    const offset = L.point((topLeft.x - bottomRight.x) / 2, (topLeft.y - bottomRight.y) / 2);
    const center = map.unproject(target.subtract(offset), flyTo.zoom);
    map.flyTo(center, flyTo.zoom, { duration: 0.9 });
  }, [flyTo, map]);

  useEffect(() => {
    if (!fitBounds || fitBounds.points.length === 0) return;
    const bounds = L.latLngBounds(fitBounds.points.map((p) => [p.lat, p.lng] as [number, number]));
    const { topLeft, bottomRight } = mapPadding();
    map.flyToBounds(bounds, { paddingTopLeft: topLeft, paddingBottomRight: bottomRight, duration: 0.9, maxZoom: 16 });
  }, [fitBounds, map]);

  return null;
}
