"use client";

import { Button, FieldError, Input, Label, ScrollShadow, Slider, TextField, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { ArrowDown, ArrowUp, Eraser, MousePointerClick, Waypoints, X } from "lucide-react";
import { useState } from "react";
import { api, keys, revalidate } from "@/lib/api";
import { formatDecimal, formatMinutes } from "@/lib/format";
import { notify, notifyError } from "@/lib/notify";
import { useUi } from "@/store/ui";
import type { RouteType } from "@/types/diskrak";
import { SectionTitle } from "../../ui/PanelHeader";
import { useNetworkIndex } from "../../map/useNetworkIndex";

export function NewLineSection() {
  const index = useNetworkIndex();
  const draftStops = useUi((s) => s.draftStops);
  const removeDraftStop = useUi((s) => s.removeDraftStop);
  const moveDraftStop = useUi((s) => s.moveDraftStop);
  const clearDraft = useUi((s) => s.clearDraft);
  const routeType = useUi((s) => s.draftRouteType);
  const setRouteType = useUi((s) => s.setDraftRouteType);
  const setNetworkSection = useUi((s) => s.setNetworkSection);
  const previewRoute = useUi((s) => s.previewRoute);
  const [lineNumber, setLineNumber] = useState("704");
  const [frequency, setFrequency] = useState(6);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const numberValid = /^[0-9A-Za-z]{1,4}$/.test(lineNumber.trim());
  const canCreate = numberValid && draftStops.length >= 2;

  const create = async () => {
    setPending(true);
    setError(null);
    try {
      const preview = await api.createRoute({ lineNumber: lineNumber.trim().toUpperCase(), routeType, stopIds: draftStops, frequencyMinutes: frequency });
      notify("success", `Linia ${preview.lineNumber} utworzona`, `${formatDecimal(preview.totalDistanceKm)} km · ~${formatMinutes(preview.estimatedTravelMinutes)} przejazdu`);
      revalidate(keys.routes);
      clearDraft();
      setNetworkSection("preview");
      previewRoute(preview.routeId);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setError(message);
      notifyError(e, "Nie utworzono linii");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-4 px-4 pt-4">
        <div className="grid grid-cols-[96px_1fr] items-start gap-3">
          <TextField value={lineNumber} onChange={setLineNumber} isInvalid={!numberValid} isRequired>
            <Label>Numer</Label>
            <Input placeholder="704" className="readout text-lg font-bold" />
            <FieldError>1–4 znaki</FieldError>
          </TextField>
          <div>
            <p className="mb-1.5 text-sm font-medium">Rodzaj linii</p>
            <ToggleButtonGroup
              aria-label="Rodzaj linii"
              selectionMode="single"
              disallowEmptySelection
              size="sm"
              fullWidth
              selectedKeys={[routeType]}
              onSelectionChange={(keys) => {
                const next = [...keys][0] as RouteType | undefined;
                if (next) setRouteType(next);
              }}
            >
              <ToggleButton id="TEMPORARY_REPLACEMENT">Zastępcza</ToggleButton>
              <ToggleButton id="PERMANENT_BUS">
                <ToggleButtonGroup.Separator />
                Autobus
              </ToggleButton>
              <ToggleButton id="PERMANENT_TRAM">
                <ToggleButtonGroup.Separator />
                Tramwaj
              </ToggleButton>
            </ToggleButtonGroup>
          </div>
        </div>

        <Slider value={frequency} onChange={(v) => setFrequency(Array.isArray(v) ? v[0] : v)} minValue={2} maxValue={30} step={1}>
          <div className="flex w-full items-center justify-between">
            <Label>Częstotliwość</Label>
            <Slider.Output className="tabular text-sm">{`co ${frequency} min`}</Slider.Output>
          </div>
          <Slider.Track>
            <Slider.Fill />
            <Slider.Thumb />
          </Slider.Track>
        </Slider>
      </div>

      <ScrollShadow className="mt-4 min-h-0 flex-1 px-4 pb-3" size={28}>
        <SectionTitle
          aside={
            draftStops.length > 0 ? (
              <Button size="sm" variant="ghost" className="h-7 text-muted" onPress={clearDraft}>
                <Eraser className="size-3.5" />
                Wyczyść
              </Button>
            ) : undefined
          }
        >
          Przystanki ({draftStops.length})
        </SectionTitle>
        {draftStops.length === 0 ? (
          <div className="flex items-start gap-3 rounded-xl border border-dashed border-border p-3.5 text-sm text-muted">
            <MousePointerClick className="mt-0.5 size-4 shrink-0 text-warning" />
            <p>
              Klikaj przystanki na mapie w kolejności jazdy. Powiększ mapę, aby je zobaczyć. Trasę między nimi wyznaczy algorytm Dijkstry —
              tramwaj pojedzie tylko po torowisku z zasilaniem.
            </p>
          </div>
        ) : (
          <ol className="space-y-1">
            {draftStops.map((stopId, i) => {
              const stop = index?.stops.get(stopId);
              return (
                <li key={`${stopId}-${i}`} className="flex items-center gap-2 rounded-lg bg-[var(--surface-secondary)] py-1.5 pr-1 pl-2">
                  <span className="readout grid size-6 shrink-0 place-items-center rounded-full bg-warning text-xs font-bold text-[oklch(0.2_0.04_70)]">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm">{stop?.name ?? stopId}</span>
                  <Button size="sm" variant="ghost" isIconOnly aria-label="W górę" isDisabled={i === 0} onPress={() => moveDraftStop(i, -1)} className="size-7 min-w-7">
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    isIconOnly
                    aria-label="W dół"
                    isDisabled={i === draftStops.length - 1}
                    onPress={() => moveDraftStop(i, 1)}
                    className="size-7 min-w-7"
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" isIconOnly aria-label="Usuń przystanek" onPress={() => removeDraftStop(i)} className="size-7 min-w-7">
                    <X className="size-3.5" />
                  </Button>
                </li>
              );
            })}
          </ol>
        )}
        {error && <p className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      </ScrollShadow>

      <div className="border-t border-separator p-3">
        <Button fullWidth onPress={create} isPending={pending} isDisabled={!canCreate}>
          <Waypoints className="size-4" />
          {draftStops.length < 2 ? "Wybierz co najmniej 2 przystanki" : `Utwórz linię ${lineNumber.trim().toUpperCase()}`}
        </Button>
      </div>
    </div>
  );
}
