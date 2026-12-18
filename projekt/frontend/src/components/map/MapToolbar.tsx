"use client";

import { Button, Tooltip } from "@heroui/react";
import { BusFront, Crosshair, Layers, MapPin, Minus, Plus, Spline, TramFront } from "lucide-react";
import { useLive } from "@/store/live";
import { useUi, type LayerVisibility } from "@/store/ui";
import { ActionMenu } from "../ui/ActionMenu";
import { VehicleInspector } from "./VehicleInspector";

const LAYERS: { key: keyof LayerVisibility; label: string; icon: React.ReactNode }[] = [
  { key: "trams", label: "Tramwaje", icon: <TramFront className="size-4" /> },
  { key: "buses", label: "Autobusy", icon: <BusFront className="size-4" /> },
  { key: "stops", label: "Przystanki", icon: <MapPin className="size-4" /> },
  { key: "network", label: "Sieć torowa i drogowa", icon: <Spline className="size-4" /> },
];

function zoomBy(delta: number) {
  window.dispatchEvent(new CustomEvent("diskrak:zoom", { detail: delta }));
}

export function MapToolbar() {
  const layers = useUi((s) => s.layers);
  const toggleLayer = useUi((s) => s.toggleLayer);
  const requestFlyTo = useUi((s) => s.requestFlyTo);
  const totals = useLive((s) => s.telemetry?.totals);
  const activeLayers = LAYERS.filter((l) => layers[l.key]).length;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[500] flex items-end justify-between gap-3">
      <div className="panel pointer-events-auto flex items-center gap-2 p-2">
        <ActionMenu
          placement="top start"
          width={212}
          header="Warstwy mapy"
          trigger={
            <Button size="sm" variant="ghost" aria-label="Warstwy mapy" className="gap-2">
              <Layers className="size-4" />
              <span className="tabular text-xs text-muted">{activeLayers}/4</span>
            </Button>
          }
          items={LAYERS.map((layer) => ({
            key: layer.key,
            label: layer.label,
            selected: layers[layer.key],
            keepOpen: true,
            onSelect: () => toggleLayer(layer.key),
          }))}
        />
        <div className="mx-0.5 h-5 w-px bg-separator" />
        <Button size="sm" variant="ghost" isIconOnly aria-label="Przybliż" onPress={() => zoomBy(1)}>
          <Plus className="size-4" />
        </Button>
        <Button size="sm" variant="ghost" isIconOnly aria-label="Oddal" onPress={() => zoomBy(-1)}>
          <Minus className="size-4" />
        </Button>
        <Tooltip delay={300}>
          <Tooltip.Trigger>
            <Button size="sm" variant="ghost" isIconOnly aria-label="Wyśrodkuj na Krakowie" onPress={() => requestFlyTo({ lat: 50.0647, lng: 19.945 }, 13)}>
              <Crosshair className="size-4" />
            </Button>
          </Tooltip.Trigger>
          <Tooltip.Content>Wyśrodkuj na Krakowie</Tooltip.Content>
        </Tooltip>
        {totals && (
          <div className="hidden items-center gap-1.5 border-l border-separator pr-1 pl-2.5 text-xs text-muted lg:flex">
            <TramFront className="size-3.5 text-tram" />
            <span className="tabular text-foreground">
              {totals.vehiclesInService}/{totals.vehiclesTotal}
            </span>
            w ruchu
          </div>
        )}
      </div>
      <VehicleInspector />
    </div>
  );
}
