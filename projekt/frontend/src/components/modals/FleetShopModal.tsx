"use client";

import { Button, Chip, Label, ListBox, Modal, ProgressBar, ScrollShadow, Select, Skeleton } from "@heroui/react";
import { BatteryCharging, Fuel, Leaf, ShoppingCart, Users, Warehouse } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api, useDepots, useModels, useTransactions } from "@/lib/api";
import { formatCompactPln, formatDecimal, formatPln, formatSignedPln } from "@/lib/format";
import { notify, notifyError } from "@/lib/notify";
import { CATEGORY_LABEL } from "@/lib/labels";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import type { DepotDTO, VehicleModelDTO } from "@/types/diskrak";
import { VehicleSilhouette } from "../ui/VehicleSilhouette";

function depotsFor(model: VehicleModelDTO, depots: DepotDTO[]) {
  if (model.category !== "TRAM") return depots;
  return depots.filter((d) => d.name.includes("Podgórze") || d.name.includes("Nowa Huta"));
}

function ModelCard({ model, depots, balance }: { model: VehicleModelDTO; depots: DepotDTO[]; balance: number }) {
  const options = depotsFor(model, depots);
  const [depotId, setDepotId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const shortfall = model.purchasePrice - balance;
  const selectedDepot = options.find((d) => d.id === depotId) ?? options.find((d) => d.parkedVehicles < d.maxFleetCapacity) ?? options[0];
  const depotFull = selectedDepot ? selectedDepot.parkedVehicles >= selectedDepot.maxFleetCapacity : true;
  const eco = Math.round(model.ecoScore * 10);

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(timer);
  }, [confirming]);

  const buy = async () => {
    if (!selectedDepot) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setPending(true);
    try {
      const vehicle = await api.purchase({ modelCode: model.code, depotId: selectedDepot.id });
      notify(
        "success",
        `${model.modelName} kupiony`,
        `${vehicle.sideNumber} · ${vehicle.lineNumber ? `wyjeżdża na linię ${vehicle.lineNumber}` : `czeka w rezerwie (${selectedDepot.name})`}`,
      );
      setConfirming(false);
    } catch (error) {
      notifyError(error, "Zakup się nie udał");
    } finally {
      setPending(false);
    }
  };

  return (
    <article className="card-quiet flex flex-col rounded-2xl p-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 className="readout text-lg leading-tight font-bold uppercase tracking-wide">{model.modelName}</h3>
          <p className="text-sm text-muted">{CATEGORY_LABEL[model.category]}</p>
        </div>
        {model.hasAutonomousBattery && (
          <Chip size="sm" variant="soft" color="success">
            <BatteryCharging className="size-3" />
            Bateria autonomiczna
          </Chip>
        )}
      </header>
      <div className="my-3 h-24">
        <VehicleSilhouette category={model.category} code={model.code} />
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
        <dt className="flex items-center gap-1.5 text-muted">
          <Users className="size-3.5" />
          Pojemność
        </dt>
        <dd className="tabular text-right font-medium">{model.maxCapacity} os.</dd>
        <dt className="text-muted">Koszt / km</dt>
        <dd className="tabular text-right font-medium">{formatDecimal(model.costPerKm)} zł</dd>
        <dt className="flex items-center gap-1.5 text-muted">
          {model.category === "DIESEL_BUS" ? <Fuel className="size-3.5" /> : <BatteryCharging className="size-3.5" />}
          {model.category === "DIESEL_BUS" ? "Zbiornik" : model.category === "TRAM" ? "Zasilanie" : "Bateria"}
        </dt>
        <dd className="tabular text-right font-medium">
          {model.category === "DIESEL_BUS"
            ? `${model.fuelTankCapacityLiters} l`
            : model.category === "TRAM"
              ? model.hasAutonomousBattery
                ? `sieć + ${model.batteryCapacityKwh} kWh`
                : "sieć trakcyjna"
              : `${model.batteryCapacityKwh} kWh`}
        </dd>
      </dl>
      <ProgressBar value={eco} size="sm" color={eco >= 80 ? "success" : eco >= 50 ? "warning" : "danger"} className="mt-3">
        <div className="flex w-full justify-between text-xs">
          <Label className="flex items-center gap-1 text-muted">
            <Leaf className="size-3" />
            Ekologia
          </Label>
          <span className="tabular font-semibold">{eco}%</span>
        </div>
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>

      <div className="mt-4 border-t border-separator pt-3">
        <Select
          aria-label="Zajezdnia docelowa"
          value={selectedDepot?.id ?? null}
          onChange={(value) => setDepotId(value ? String(value) : null)}
          fullWidth
          className="mb-3"
        >
          <Label className="text-xs text-muted">Zajezdnia docelowa</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {options.map((depot) => (
                <ListBox.Item key={depot.id} id={depot.id} textValue={depot.name}>
                  <span className="flex-1">{depot.name.replace("Zajezdnia ", "")}</span>
                  <span className="tabular ml-3 text-xs text-muted">
                    {depot.parkedVehicles}/{depot.maxFleetCapacity} miejsc
                  </span>
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
        <div className="flex items-center justify-between gap-3">
          <span className="readout text-2xl font-bold">{formatCompactPln(model.purchasePrice)}</span>
          <Button
            variant={confirming ? "primary" : "secondary"}
            onPress={buy}
            isPending={pending}
            isDisabled={shortfall > 0 || depotFull || !selectedDepot}
            aria-label={confirming ? `Potwierdź zakup ${model.modelName}` : `Kup ${model.modelName}`}
          >
            <ShoppingCart className="size-4" />
            {shortfall > 0 ? `Brakuje ${formatCompactPln(shortfall)}` : depotFull ? "Zajezdnia pełna" : confirming ? "Potwierdź zakup" : "Kup pojazd"}
          </Button>
        </div>
      </div>
    </article>
  );
}

export function FleetShopModal() {
  const modal = useUi((s) => s.modal);
  const openModal = useUi((s) => s.openModal);
  const isOpen = modal === "shop";
  const { data: models } = useModels();
  const { data: depots } = useDepots(isOpen);
  const { data: transactions } = useTransactions(isOpen);
  const balance = useLive((s) => s.telemetry?.budget.balancePln ?? 0);
  const capacity = useMemo(() => {
    if (!depots) return null;
    return {
      parked: depots.reduce((sum, d) => sum + d.parkedVehicles, 0),
      total: depots.reduce((sum, d) => sum + d.maxFleetCapacity, 0),
    };
  }, [depots]);

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => openModal(open ? "shop" : null)} variant="blur">
      <Modal.Container size="cover" scroll="inside">
        <Modal.Dialog aria-label="Sklep taborowy" className="max-w-[1320px]">
          <Modal.CloseTrigger />
          <Modal.Header className="flex-row flex-wrap items-center gap-x-6 gap-y-2 pr-12">
            <Modal.Heading className="panel-title text-lg">Sklep taborowy</Modal.Heading>
            <span className="text-sm text-muted">
              Stan konta <span className="readout text-lg font-semibold text-warning">{formatPln(balance)}</span>
            </span>
            {capacity && (
              <span className="flex items-center gap-1.5 text-sm text-muted">
                <Warehouse className="size-4" />
                Miejsca w zajezdniach{" "}
                <span className="readout text-lg font-semibold text-foreground">
                  {capacity.parked}/{capacity.total}
                </span>
              </span>
            )}
          </Modal.Header>
          <Modal.Body className="grid min-h-0 gap-5 lg:grid-cols-[1fr_320px]">
            <div className="grid content-start gap-4 md:grid-cols-2">
              {!models &&
                Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[420px] rounded-2xl" />)}
              {models?.map((model) => (
                <ModelCard key={model.code} model={model} depots={depots ?? []} balance={balance} />
              ))}
            </div>
            <aside className="card-quiet flex min-h-0 flex-col rounded-2xl">
              <h3 className="panel-title px-4 pt-4 pb-2">Historia transakcji</h3>
              <ScrollShadow className="max-h-[66vh] min-h-0 flex-1 px-4 pb-4" size={28}>
                {!transactions && <Skeleton className="h-40 rounded-lg" />}
                <ul className="space-y-2.5">
                  {transactions?.map((transaction) => (
                    <li key={transaction.id} className="flex gap-3">
                      <span className={`mt-0.5 w-0.5 shrink-0 self-stretch rounded ${transaction.amountPln >= 0 ? "bg-success" : "bg-danger"}`} />
                      <div className="min-w-0">
                        <p className={`readout tabular text-base font-semibold ${transaction.amountPln >= 0 ? "text-success" : "text-danger"}`}>
                          {formatSignedPln(transaction.amountPln)}
                        </p>
                        <p className="truncate text-sm">{transaction.title}</p>
                        <p className="tabular text-xs text-muted">{transaction.simulatedClock} czasu gry</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </ScrollShadow>
            </aside>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
