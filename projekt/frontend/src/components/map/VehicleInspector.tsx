"use client";

import { Button, Chip, Label, ProgressBar } from "@heroui/react";
import { IdCard, LocateFixed, X } from "lucide-react";
import { useDrivers } from "@/lib/api";
import { formatDecimal } from "@/lib/format";
import { CATEGORY_LABEL, VEHICLE_STATE_LABEL, VEHICLE_STATE_TONE } from "@/lib/labels";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import { VehicleGlyph } from "../ui/VehicleGlyph";

export function VehicleInspector() {
  const focusVehicleId = useUi((s) => s.focusVehicleId);
  const focusVehicle = useUi((s) => s.focusVehicle);
  const requestFlyTo = useUi((s) => s.requestFlyTo);
  const setLeftTab = useUi((s) => s.setLeftTab);
  const selectDriver = useUi((s) => s.selectDriver);
  const vehicle = useLive((s) => s.telemetry?.vehicles.find((v) => v.id === focusVehicleId));
  const { data: drivers } = useDrivers(false);
  if (!vehicle) return null;
  const driver = drivers?.find((d) => d.id === vehicle.driverId);
  const load = vehicle.capacity > 0 ? vehicle.passengers / vehicle.capacity : 0;
  const energyLabel = vehicle.category === "DIESEL_BUS" ? "Paliwo" : vehicle.category === "TRAM" ? "Bateria autonomiczna" : "Bateria";

  return (
    <section className="panel pointer-events-auto w-80 p-4" aria-label={`Pojazd ${vehicle.sideNumber}`}>
      <header className="flex items-start gap-3">
        <VehicleGlyph category={vehicle.category} className="mt-0.5 size-9" />
        <div className="min-w-0 flex-1">
          <h3 className="readout text-lg leading-tight font-semibold">
            {vehicle.sideNumber} · linia {vehicle.lineNumber ?? "—"}
          </h3>
          <p className="truncate text-xs text-muted">
            {vehicle.modelName} · {CATEGORY_LABEL[vehicle.category]}
          </p>
        </div>
        <Button size="sm" variant="ghost" isIconOnly aria-label="Zamknij" onPress={() => focusVehicle(null)}>
          <X className="size-4" />
        </Button>
      </header>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Chip size="sm" variant="soft" color={VEHICLE_STATE_TONE[vehicle.state]}>
          {VEHICLE_STATE_LABEL[vehicle.state]}
        </Chip>
        {vehicle.delayMinutes >= 1 && (
          <Chip size="sm" variant="soft" color="warning">
            +{formatDecimal(vehicle.delayMinutes)} min
          </Chip>
        )}
      </div>
      <div className="mt-3 space-y-3">
        <ProgressBar value={load * 100} size="sm" color={load > 0.9 ? "danger" : load > 0.7 ? "warning" : "accent"}>
          <div className="flex w-full justify-between text-xs">
            <Label className="text-muted">Pasażerowie</Label>
            <span className="tabular">
              {vehicle.passengers} / {vehicle.capacity}
            </span>
          </div>
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
        {(vehicle.category !== "TRAM" || vehicle.modelCode === "LAJKONIK") && (
          <ProgressBar value={vehicle.energyPercent} size="sm" color={vehicle.energyPercent < 20 ? "danger" : vehicle.energyPercent < 40 ? "warning" : "success"}>
            <div className="flex w-full justify-between text-xs">
              <Label className="text-muted">{energyLabel}</Label>
              <span className="tabular">{Math.round(vehicle.energyPercent)}%</span>
            </div>
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
        )}
      </div>
      <footer className="mt-4 flex gap-2">
        <Button size="sm" variant="secondary" onPress={() => requestFlyTo(vehicle.position, 16)}>
          <LocateFixed className="size-4" />
          Pokaż
        </Button>
        {driver && (
          <Button
            size="sm"
            variant="secondary"
            onPress={() => {
              setLeftTab("drivers");
              selectDriver(driver.id);
            }}
          >
            <IdCard className="size-4" />
            {driver.firstName} {driver.lastName}
          </Button>
        )}
      </footer>
    </section>
  );
}
