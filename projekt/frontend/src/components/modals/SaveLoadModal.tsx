"use client";

import { AlertDialog, Button, Input, Label, Modal, ScrollShadow, Skeleton, TextField } from "@heroui/react";
import { FolderOpen, HardDrive, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { api, keys, revalidate, useSaves } from "@/lib/api";
import { formatDecimal, formatPln } from "@/lib/format";
import { notify, notifyError } from "@/lib/notify";
import { RANK_LABEL } from "@/lib/labels";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import type { SaveSlotDTO } from "@/types/diskrak";
import { EmptyState } from "../ui/PanelHeader";

function defaultName(clock: string | undefined) {
  if (!clock) return "Zapis zmiany";
  const hour = Number(clock.slice(0, 2));
  const phase = hour < 9 ? "Poranny szczyt" : hour < 15 ? "Południe" : hour < 18 ? "Popołudniowy szczyt" : "Wieczór";
  return `${phase} ${clock.slice(0, 5)}`;
}

export function SaveLoadModal() {
  const modal = useUi((s) => s.modal);
  const openModal = useUi((s) => s.openModal);
  const isOpen = modal === "saves";
  const { data: saves, isLoading } = useSaves(isOpen);
  const clock = useLive((s) => s.telemetry?.simulatedClock);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<number | null>(null);
  const [toLoad, setToLoad] = useState<SaveSlotDTO | null>(null);

  useEffect(() => {
    if (isOpen) setName(defaultName(useLive.getState().telemetry?.simulatedClock));
  }, [isOpen]);

  const save = async () => {
    setSaving(true);
    try {
      const slot = await api.save(name.trim() || defaultName(clock));
      notify("success", "Gra zapisana", `„${slot.saveName}” · ${slot.inGameClock}`);
      revalidate(keys.saves);
      setName(defaultName(clock));
    } catch (error) {
      notifyError(error, "Nie zapisano gry");
    } finally {
      setSaving(false);
    }
  };

  const load = async (slot: SaveSlotDTO) => {
    setPending(slot.id);
    try {
      await api.load(slot.id);
      setToLoad(null);
      openModal(null);
    } catch (error) {
      notifyError(error, "Nie wczytano zapisu");
    } finally {
      setPending(null);
    }
  };

  const remove = async (slot: SaveSlotDTO) => {
    setPending(slot.id);
    try {
      await api.deleteSave(slot.id);
      revalidate(keys.saves);
    } catch (error) {
      notifyError(error, "Nie usunięto zapisu");
    } finally {
      setPending(null);
    }
  };

  return (
    <>
      <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => openModal(open ? "saves" : null)} variant="blur">
        <Modal.Container size="lg" scroll="inside">
          <Modal.Dialog aria-label="Zapis i wczytanie gry" className="sm:max-w-[640px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading className="panel-title text-lg">Zapis i wczytanie gry</Modal.Heading>
              <p className="text-sm text-muted">Migawka całego świata (Memento): zegar, budżet, ocena, sieć, pojazdy, kierowcy i zdarzenia.</p>
            </Modal.Header>
            <Modal.Body className="space-y-5">
              <form
                className="flex items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void save();
                }}
              >
                <TextField value={name} onChange={setName} fullWidth>
                  <Label>Nazwa zapisu</Label>
                  <Input placeholder="np. Poranny szczyt 08:15" />
                </TextField>
                <Button type="submit" isPending={saving}>
                  <Save className="size-4" />
                  Zapisz
                </Button>
              </form>

              <section>
                <h3 className="readout mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">Sloty zapisu</h3>
                {isLoading && !saves && <Skeleton className="h-24 rounded-xl" />}
                {saves && saves.length === 0 && (
                  <EmptyState icon={<HardDrive className="size-5" />} title="Brak zapisów">
                    Zapisz stan przed ryzykowną decyzją — wczytanie przywróci świat bez restartu serwera.
                  </EmptyState>
                )}
                <ScrollShadow className="max-h-[48vh]" size={24}>
                  <ul className="space-y-2">
                    {saves?.map((slot) => (
                      <li key={slot.id} className="card-quiet flex items-center gap-3 rounded-xl px-3.5 py-3">
                        <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--surface-tertiary)]">
                          <span className="readout text-sm font-bold">{slot.inGameClock}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold">{slot.saveName}</p>
                          <p className="tabular truncate text-xs text-muted">
                            {formatPln(slot.budgetPln)} · ocena {formatDecimal(slot.dispatcherScore)}% · {RANK_LABEL[slot.dispatcherRank]}
                          </p>
                          <p className="tabular text-[11px] text-muted/80">
                            zapisano {new Date(slot.createdAt).toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" })}
                          </p>
                        </div>
                        <Button size="sm" variant="secondary" onPress={() => setToLoad(slot)} isDisabled={pending !== null}>
                          <FolderOpen className="size-4" />
                          Wczytaj
                        </Button>
                        <Button size="sm" variant="ghost" isIconOnly aria-label={`Usuń zapis ${slot.saveName}`} onPress={() => remove(slot)} isPending={pending === slot.id && !toLoad}>
                          <Trash2 className="size-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </ScrollShadow>
              </section>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <AlertDialog.Backdrop isOpen={toLoad !== null} onOpenChange={(open) => !open && setToLoad(null)}>
        <AlertDialog.Container size="sm">
          <AlertDialog.Dialog>
            <AlertDialog.Header>
              <AlertDialog.Icon status="warning" />
              <AlertDialog.Heading>Wczytać „{toLoad?.saveName}”?</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p className="text-sm text-muted">Bieżący stan zmiany zostanie zastąpiony stanem z godziny {toLoad?.inGameClock}. Niezapisane decyzje przepadną.</p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                Anuluj
              </Button>
              <Button onPress={() => toLoad && load(toLoad)} isPending={toLoad !== null && pending === toLoad.id}>
                <FolderOpen className="size-4" />
                Wczytaj zapis
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </>
  );
}
