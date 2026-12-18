"use client";

import { Toast } from "@heroui/react";
import dynamic from "next/dynamic";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useLiveConnection } from "@/hooks/useLiveConnection";
import { useUi } from "@/store/ui";
import { TopDispatcherHud } from "./hud/TopDispatcherHud";
import { ConnectionBanner } from "./map/ConnectionBanner";
import { IncidentStrip } from "./map/IncidentStrip";
import { MapContextMenu } from "./map/MapContextMenu";
import { MapModeBanner } from "./map/MapModeBanner";
import { MapToolbar } from "./map/MapToolbar";
import { AnalyticsBarsModal } from "./modals/AnalyticsBarsModal";
import { FleetShopModal } from "./modals/FleetShopModal";
import { SaveLoadModal } from "./modals/SaveLoadModal";
import { DriverCardPanel } from "./sidebar-left/DriverCardPanel";
import { LeftPanel } from "./sidebar-left/LeftPanel";
import { LeftRail } from "./sidebar-left/LeftRail";

const KrakowMapCanvas = dynamic(() => import("./map/KrakowMapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center bg-background">
      <p className="readout text-sm uppercase tracking-[0.2em] text-muted">Ładowanie mapy Krakowa…</p>
    </div>
  ),
});

export function CommandCenter() {
  useLiveConnection();
  useHotkeys();
  const leftOpen = useUi((s) => s.leftOpen);

  return (
    <div className="relative h-dvh w-dvw overflow-hidden bg-background text-foreground">
      <div className="absolute inset-0 top-14 isolate z-0">
        <KrakowMapCanvas />
      </div>
      <TopDispatcherHud />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 top-14 z-10 flex gap-3 p-3">
        <LeftRail />
        {leftOpen && <LeftPanel />}
        <div className="relative min-w-0 flex-1">
          <IncidentStrip />
          <MapModeBanner />
          <DriverCardPanel />
          <MapToolbar />
        </div>
      </div>
      <ConnectionBanner />
      <FleetShopModal />
      <AnalyticsBarsModal />
      <SaveLoadModal />
      <MapContextMenu />
      <Toast.Provider placement="bottom" maxVisibleToasts={4} width={420} />
    </div>
  );
}
