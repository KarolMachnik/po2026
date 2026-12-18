"use client";

import { AlertDialog, Button, Chip, Label, ProgressBar, Separator } from "@heroui/react";
import { Coffee, LocateFixed, Repeat, Sparkle, UserX, X } from "lucide-react";
import { useState } from "react";
import { api, useDrivers } from "@/lib/api";
import { formatRate } from "@/lib/format";
import { notify, notifyError } from "@/lib/notify";
import { DRIVER_STATE_LABEL, DRIVER_STATE_TONE, LICENSE_LABEL } from "@/lib/labels";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import { DriverAvatar } from "../ui/DriverAvatar";
import { Tachograph } from "./Tachograph";

function Meter({ label, value, warnAt = 60, dangerAt = 80 }: { label: string; value: number; warnAt?: number; dangerAt?: number }) {
  return (
    <ProgressBar value={value} size="sm" color={value >= dangerAt ? "danger" : value >= warnAt ? "warning" : "success"}>
      <div className="flex w-full justify-between text-xs">
        <Label className="text-muted">{label}</Label>
        <span className="tabular font-semibold">{value}%</span>
      </div>
      <ProgressBar.Track>
        <ProgressBar.Fill />
      </ProgressBar.Track>
    </ProgressBar>
  );
}

export function DriverCardPanel() {
  const selectedDriverId = useUi((s) => s.selectedDriverId);
  const leftTab = useUi((s) => s.leftTab);
  const leftOpen = useUi((s) => s.leftOpen);
  const selectDriver = useUi((s) => s.selectDriver);
  const requestFlyTo = useUi((s) => s.requestFlyTo);
  const focusVehicle = useUi((s) => s.focusVehicle);
  const { data } = useDrivers(true);
  const vehiclePosition = useLive((s) => {
    const driver = data?.find((d) => d.id === selectedDriverId);
    return driver?.assignedVehicleId ? s.telemetry?.vehicles.find((v) => v.id === driver.assignedVehicleId)?.position : undefined;
  });
  const [pending, setPending] = useState<"break" | "swap" | "dismiss" | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const driver = data?.find((d) => d.id === selectedDriverId);
  if (!driver || leftTab !== "drivers" || !leftOpen) return null;

  const act = async (kind: "break" | "swap" | "dismiss") => {
    setPending(kind);
    try {
      if (kind === "break") {
        await api.sendOnBreak(driver.id);
        notify("info", "Przerwa 15 min", `${driver.firstName} ${driver.lastName}`);
      } else if (kind === "swap") {
        const fresh = await api.swapOnRoute(driver.id);
        notify("success", "Kierowca podmieniony", `${fresh.firstName} ${fresh.lastName} przejmuje ${fresh.assignedVehicleSideNumber ?? "pojazd"}`);
      } else {
        await api.dismiss(driver.id);
        notify("warning", "Pracownik zwolniony", `${driver.firstName} ${driver.lastName} (${driver.employeeCode})`);
        selectDriver(null);
      }
    } catch (error) {
      notifyError(error);
    } finally {
      setPending(null);
      setConfirmOpen(false);
    }
  };

  return (
    <section className="panel pointer-events-auto absolute top-0 left-0 z-[520] flex max-h-[calc(100%-4.25rem)] w-[372px] flex-col overflow-y-auto" aria-label="Karta Informacyjna Kierowcy MPK">
      <header className="flex items-center justify-between border-b border-separator px-4 pt-3.5 pb-3">
        <h2 className="panel-title">Karta informacyjna MPK</h2>
        <Button size="sm" variant="ghost" isIconOnly aria-label="Zamknij kartę" onPress={() => selectDriver(null)}>
          <X className="size-4" />
        </Button>
      </header>

      <div className="space-y-4 p-4">
        <div className="flex items-start gap-3.5">
          <DriverAvatar seed={driver.avatarSeed} firstName={driver.firstName} lastName={driver.lastName} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="readout text-[22px] leading-tight font-bold">
              {driver.firstName} {driver.lastName}
            </p>
            <p className="tabular text-sm text-muted">
              {driver.employeeCode} · {driver.age} lat · {formatRate(driver.hourlyWagePln)}
            </p>
            <Chip size="sm" variant="soft" color={DRIVER_STATE_TONE[driver.currentState]} className="mt-1.5">
              {DRIVER_STATE_LABEL[driver.currentState]}
            </Chip>
          </div>
        </div>

        {driver.assignedVehicleSideNumber && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-secondary)] px-3 py-2 text-sm">
            <span>
              Prowadzi <span className="font-semibold">{driver.assignedVehicleSideNumber}</span>
              {driver.assignedLineNumber ? (
                <>
                  {" "}
                  · linia <span className="font-semibold">{driver.assignedLineNumber}</span>
                </>
              ) : null}
            </span>
            {vehiclePosition && (
              <Button
                size="sm"
                variant="ghost"
                onPress={() => {
                  requestFlyTo(vehiclePosition, 16);
                  if (driver.assignedVehicleId) focusVehicle(driver.assignedVehicleId);
                }}
              >
                <LocateFixed className="size-4" />
                Na mapie
              </Button>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="mb-1.5 text-[11px] uppercase tracking-wide text-muted">Uprawnienia</p>
            <div className="flex flex-wrap gap-1">
              {driver.licenses.map((license) => (
                <Chip key={license} size="sm" variant="secondary" color="accent">
                  {LICENSE_LABEL[license]}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[11px] uppercase tracking-wide text-muted">Cecha</p>
            <Chip size="sm" variant="soft" color="success">
              <Sparkle className="size-3" />
              {driver.traitName}
            </Chip>
          </div>
        </div>
        <p className="text-sm leading-snug text-foreground/85">{driver.traitDescription}</p>

        <Separator />

        <div>
          <p className="mb-3 text-[11px] uppercase tracking-wide text-muted">Tachograf</p>
          <Tachograph driver={driver} />
        </div>

        <div className="space-y-2.5">
          <Meter label="Zmęczenie" value={driver.fatigueLevel} />
          <Meter label="Stres" value={driver.stressLevel} warnAt={55} dangerAt={75} />
        </div>
      </div>

      <footer className="grid grid-cols-2 gap-2 border-t border-separator p-3">
        <Button size="sm" variant="secondary" onPress={() => act("break")} isPending={pending === "break"} isDisabled={pending !== null || driver.currentState === "ON_MANDATORY_BREAK"}>
          <Coffee className="size-4" />
          Przerwa 15 min
        </Button>
        <Button size="sm" variant="secondary" onPress={() => act("swap")} isPending={pending === "swap"} isDisabled={pending !== null || !driver.assignedVehicleId}>
          <Repeat className="size-4" />
          Podmień na trasie
        </Button>
        <Button size="sm" variant="danger-soft" className="col-span-2" isDisabled={pending !== null} onPress={() => setConfirmOpen(true)}>
          <UserX className="size-4" />
          Zwolnij pracownika
        </Button>
        <AlertDialog.Backdrop isOpen={confirmOpen} onOpenChange={setConfirmOpen}>
            <AlertDialog.Container size="sm">
              <AlertDialog.Dialog>
                <AlertDialog.Header>
                  <AlertDialog.Icon status="danger" />
                  <AlertDialog.Heading>
                    Zwolnić {driver.firstName} {driver.lastName}?
                  </AlertDialog.Heading>
                </AlertDialog.Header>
                <AlertDialog.Body>
                  <p className="text-sm text-muted">
                    {driver.assignedVehicleSideNumber
                      ? `Kierowca prowadzi ${driver.assignedVehicleSideNumber}. Pojazd przejmie zmiennik z rezerwy — jeśli go nie ma, zwolnienie się nie uda.`
                      : "Kierowca zniknie z kadry. Tej decyzji nie da się cofnąć."}
                  </p>
                </AlertDialog.Body>
                <AlertDialog.Footer>
                  <Button slot="close" variant="tertiary">
                    Zostaw
                  </Button>
                  <Button variant="danger" onPress={() => act("dismiss")} isPending={pending === "dismiss"}>
                    Zwolnij
                  </Button>
                </AlertDialog.Footer>
              </AlertDialog.Dialog>
            </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </footer>
    </section>
  );
}
