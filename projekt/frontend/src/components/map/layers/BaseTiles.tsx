"use client";

import { useRef, useState } from "react";
import { TileLayer } from "react-leaflet";

const STADIA = {
  url: "https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png",
  attribution:
    '&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · dane: GTFS MPK Kraków',
};

const ESRI = {
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
  labels: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
  attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ · dane: GTFS MPK Kraków",
};

export function BaseTiles() {
  const custom = process.env.NEXT_PUBLIC_TILE_URL;
  const [provider, setProvider] = useState<"stadia" | "esri">("stadia");
  const errors = useRef(0);

  if (custom) {
    return <TileLayer url={custom} attribution="&copy; OpenStreetMap · dane: GTFS MPK Kraków" maxZoom={19} />;
  }
  if (provider === "esri") {
    return (
      <>
        <TileLayer url={ESRI.url} attribution={ESRI.attribution} maxZoom={18} maxNativeZoom={16} />
        <TileLayer url={ESRI.labels} maxZoom={18} maxNativeZoom={16} opacity={0.7} />
      </>
    );
  }
  return (
    <TileLayer
      url={STADIA.url}
      attribution={STADIA.attribution}
      maxZoom={20}
      eventHandlers={{
        tileerror: () => {
          errors.current += 1;
          if (errors.current === 4) setProvider("esri");
        },
      }}
    />
  );
}
