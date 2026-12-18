"use client";

import { Button, Description, FieldError, Input, Label, Switch, TextField } from "@heroui/react";
import { BatteryCharging, MapPinPlus, RotateCcw } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import { formatPln } from "@/lib/format";
import { notify, notifyError } from "@/lib/notify";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import { StatRow } from "../../ui/PanelHeader";

const STOP_COST = 180_000;
const STOP_WITH_CHARGER_COST = 350_000;

export function BuildStopSection() {
  const pendingStop = useUi((s) => s.pendingStop);
  const setPendingStop = useUi((s) => s.setPendingStop);
  const requestFlyTo = useUi((s) => s.requestFlyTo);
  const balance = useLive((s) => s.telemetry?.budget.balancePln ?? 0);
  const [name, setName] = useState("");
  const [terminalLoop, setTerminalLoop] = useState(false);
  const [charger, setCharger] = useState(false);
  const [pending, setPending] = useState(false);
  const cost = charger ? STOP_WITH_CHARGER_COST : STOP_COST;
  const affordable = balance >= cost;
  const nameValid = name.trim().length >= 2 && name.trim().length <= 60;

  if (!pendingStop) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <div className="grid size-12 place-items-center rounded-2xl bg-reroute/15 text-reroute">
          <MapPinPlus className="size-6" />
        </div>
        <p className="mt-4 font-semibold">Kliknij odcinek sieci na mapie</p>
        <p className="mt-1.5 max-w-[32ch] text-sm text-muted">
          Odcinek podświetli się na zielono. Nowy przystanek podzieli go na dwa — w obu kierunkach jazdy.
        </p>
        <div className="mt-5 flex items-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-1 w-5 rounded bg-tram" /> torowisko
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1 w-5 rounded bg-bus" /> droga
          </span>
        </div>
        <p className="mt-6 text-xs text-muted">
          Koszt: {formatPln(STOP_COST)} · z ładowarką pantografową {formatPln(STOP_WITH_CHARGER_COST)}
        </p>
      </div>
    );
  }

  const build = async () => {
    setPending(true);
    try {
      const stop = await api.buildStop({
        name: name.trim(),
        segmentId: pendingStop.segmentId,
        coordinates: pendingStop.coordinates,
        terminalLoop,
        pantographCharger: charger,
      });
      notify("success", `Przystanek „${stop.name}” zbudowany`, `Koszt ${formatPln(stop.constructionCost)}`);
      requestFlyTo(stop.coordinates, 17);
      setPendingStop(null);
      setName("");
      setTerminalLoop(false);
      setCharger(false);
    } catch (error) {
      notifyError(error, "Nie zbudowano przystanku");
    } finally {
      setPending(false);
    }
  };

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (nameValid && affordable) void build();
      }}
    >
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        <div className="rounded-xl bg-[var(--surface-secondary)] px-3.5 py-3">
          <p className="text-xs uppercase tracking-wide text-muted">Odcinek</p>
          <p className="mt-0.5 font-semibold">
            {pendingStop.fromName} <span className="text-muted">→</span> {pendingStop.toName}
          </p>
          <Button size="sm" variant="ghost" className="mt-1 -ml-2 text-muted" onPress={() => setPendingStop(null)}>
            <RotateCcw className="size-3.5" />
            Wybierz inny odcinek
          </Button>
        </div>

        <TextField value={name} onChange={setName} isRequired isInvalid={name.length > 0 && !nameValid} fullWidth autoFocus>
          <Label>Nazwa przystanku</Label>
          <Input placeholder="np. Kurdwanów Nowy" />
          <FieldError>Nazwa: od 2 do 60 znaków</FieldError>
        </TextField>

        <Switch isSelected={terminalLoop} onChange={setTerminalLoop}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            Pętla
          </Switch.Content>
          <Description className="pl-12">Pojazdy mogą tu zawracać i kończyć kursy</Description>
        </Switch>

        <Switch isSelected={charger} onChange={setCharger}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            <span className="flex items-center gap-1.5">
              <BatteryCharging className="size-4 text-info" />
              Ładowarka pantografowa
            </span>
          </Switch.Content>
          <Description className="pl-12">Doładowuje autobusy elektryczne na postoju (+{formatPln(STOP_WITH_CHARGER_COST - STOP_COST)})</Description>
        </Switch>

        <div className="rounded-xl border border-border px-3.5 py-2">
          <StatRow label="Koszt budowy" value={formatPln(cost)} />
          <StatRow label="Budżet po budowie" value={formatPln(balance - cost)} tone={affordable ? undefined : "danger"} />
        </div>
      </div>
      <div className="border-t border-separator p-3">
        <Button type="submit" fullWidth isPending={pending} isDisabled={!nameValid || !affordable}>
          <MapPinPlus className="size-4" />
          {affordable ? `Zbuduj przystanek · ${formatPln(cost)}` : `Brakuje ${formatPln(cost - balance)}`}
        </Button>
      </div>
    </form>
  );
}
