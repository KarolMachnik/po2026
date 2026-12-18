"use client";

import { Button, Chip, Popover, ScrollShadow } from "@heroui/react";
import { CircleCheck, Siren, Zap } from "lucide-react";
import { useState } from "react";
import { api, useScenarios } from "@/lib/api";
import { notifyError } from "@/lib/notify";
import { SEVERITY_LABEL, SEVERITY_TONE } from "@/lib/labels";
import { selectIncidents, useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import type { ScenarioType } from "@/types/diskrak";

export function ScenarioInjector() {
  const { data: scenarios } = useScenarios();
  const incidents = useLive(selectIncidents);
  const setLeftTab = useUi((s) => s.setLeftTab);
  const requestFlyTo = useUi((s) => s.requestFlyTo);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  const trigger = async (type: ScenarioType) => {
    setPending(type);
    try {
      const incident = await api.triggerScenario(type);
      setOpen(false);
      setLeftTab("assistant");
      requestFlyTo(incident.epicenter, 15);
    } catch (error) {
      notifyError(error, "Nie wywołano scenariusza");
    } finally {
      setPending(null);
    }
  };

  const resolve = async (id: string) => {
    setPending(id);
    try {
      await api.resolveIncident(id);
    } catch (error) {
      notifyError(error, "Nie zakończono zdarzenia");
    } finally {
      setPending(null);
    }
  };

  return (
    <section className="panel shrink-0 p-3" aria-label="Wyzwalacz scenariuszy">
      {incidents.length > 0 && (
        <ul className="mb-2.5 space-y-1.5">
          {incidents.map((incident) => (
            <li key={incident.id} className="flex items-center gap-2 rounded-lg bg-danger/10 py-1.5 pr-1.5 pl-2.5">
              <Siren className="size-3.5 shrink-0 text-danger" />
              <span className="min-w-0 flex-1 truncate text-sm">{incident.title}</span>
              <Button size="sm" variant="ghost" className="h-7 text-xs" onPress={() => resolve(incident.id)} isPending={pending === incident.id}>
                <CircleCheck className="size-3.5" />
                Zakończ
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Popover isOpen={open} onOpenChange={setOpen}>
        <Popover.Trigger>
          <Button fullWidth variant="danger-soft">
            <Zap className="size-4" />
            Wywołaj scenariusz krakowski
          </Button>
        </Popover.Trigger>
        <Popover.Content placement="top" offset={10} className="w-[360px]">
          <Popover.Dialog className="p-0">
            <div className="border-b border-separator px-4 pt-4 pb-3">
              <Popover.Heading className="panel-title">Panel scenariuszy</Popover.Heading>
              <p className="mt-0.5 text-xs text-muted">Wypadki składają się z modularnych efektów (Epic 6). Asystent zareaguje po chwili.</p>
            </div>
            <ScrollShadow className="max-h-[62vh] space-y-2 p-3">
              {scenarios?.map((scenario) => {
                const active = incidents.some((i) => i.scenarioType === scenario.type);
                return (
                  <article key={scenario.type} className="card-quiet rounded-xl p-3">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="readout text-base leading-tight font-semibold uppercase tracking-wide">{scenario.title}</h3>
                        <p className="text-xs text-muted">{scenario.subtitle}</p>
                      </div>
                      <Chip size="sm" variant="soft" color={SEVERITY_TONE[scenario.severity]}>
                        {SEVERITY_LABEL[scenario.severity]}
                      </Chip>
                    </div>
                    <p className="mt-2 text-[13px] leading-snug text-foreground/85">{scenario.description}</p>
                    <ul className="mt-1.5 space-y-0.5 text-xs text-muted">
                      {scenario.effectsSummary.map((effect) => (
                        <li key={effect}>• {effect}</li>
                      ))}
                    </ul>
                    <div className="mt-2.5 flex justify-end">
                      <Button size="sm" variant="danger" onPress={() => trigger(scenario.type)} isPending={pending === scenario.type} isDisabled={active || pending !== null}>
                        <Siren className="size-3.5" />
                        {active ? "Trwa" : "Wywołaj"}
                      </Button>
                    </div>
                  </article>
                );
              })}
              {!scenarios && <p className="p-4 text-sm text-muted">Backend nie udostępnia jeszcze scenariuszy (GET /api/incidents/scenarios).</p>}
            </ScrollShadow>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    </section>
  );
}
