"use client";

import { Button } from "@heroui/react";
import { MapPinPlus, Waypoints, X } from "lucide-react";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";

export function MapModeBanner() {
  const mapMode = useUi((s) => s.mapMode);
  const pendingStop = useUi((s) => s.pendingStop);
  const draftCount = useUi((s) => s.draftStops.length);
  const setNetworkSection = useUi((s) => s.setNetworkSection);
  const hasIncidents = useLive((s) => (s.telemetry?.activeIncidents.length ?? 0) > 0);
  if (mapMode === "idle") return null;

  const build = mapMode === "build-stop";
  const text = build
    ? pendingStop
      ? `Wybrano odcinek ${pendingStop.fromName} → ${pendingStop.toName}. Uzupełnij formularz w kreatorze.`
      : "Kliknij odcinek sieci, na którym ma stanąć nowy przystanek."
    : draftCount === 0
      ? "Klikaj kolejne przystanki na mapie (powiększ, aby je zobaczyć). Trasa wyznaczy się po sieci."
      : `Wybrane przystanki: ${draftCount}. Klikaj dalej albo utwórz linię w kreatorze.`;

  return (
    <div className={`pointer-events-none absolute inset-x-0 z-[490] flex justify-center ${hasIncidents ? "top-14" : "top-0"}`}>
      <div className="panel pointer-events-auto flex items-center gap-3 py-2 pr-2 pl-4">
        {build ? <MapPinPlus className="size-4 text-reroute" /> : <Waypoints className="size-4 text-warning" />}
        <p className="text-sm">
          <span className="readout mr-2 font-semibold uppercase tracking-wide">{build ? "Budowa przystanku" : "Nowa linia"}</span>
          <span className="text-muted">{text}</span>
        </p>
        <Button size="sm" variant="ghost" isIconOnly aria-label="Zakończ tryb" onPress={() => setNetworkSection("preview")}>
          <X className="size-4" />
        </Button>
      </div>
    </div>
  );
}
