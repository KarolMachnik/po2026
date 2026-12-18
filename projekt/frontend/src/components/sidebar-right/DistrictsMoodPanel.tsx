"use client";

import { Button, ProgressBar, Tooltip } from "@heroui/react";
import { ChevronDown, ChevronUp, MoveDown, MoveUp } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { districtNumeral, formatDecimal, shortDistrict } from "@/lib/format";
import { satisfactionTone } from "@/lib/labels";
import { useLive } from "@/store/live";
import type { DistrictDTO } from "@/types/diskrak";

const WEIGHT_LABELS: { key: keyof DistrictDTO["weights"]; label: string }[] = [
  { key: "punctualityWeight", label: "Punktualność" },
  { key: "ecoFleetWeight", label: "Ekologia floty" },
  { key: "overcrowdingWeight", label: "Tłok" },
  { key: "replacementSpeedWeight", label: "Linie zastępcze" },
];

function WeightsTooltip({ district }: { district: DistrictDTO }) {
  return (
    <div className="w-56 py-1">
      <p className="font-semibold">{shortDistrict(district.name)}</p>
      <p className="mb-2 text-xs text-muted">Wrażliwość mieszkańców (0,5–2,5) · waga populacji {formatDecimal(district.populationWeight)}</p>
      <ul className="space-y-1.5">
        {WEIGHT_LABELS.map(({ key, label }) => {
          const value = district.weights[key];
          const strong = value >= 2;
          return (
            <li key={key} className="grid grid-cols-[1fr_72px_32px] items-center gap-2 text-xs">
              <span className={strong ? "text-foreground" : "text-muted"}>{label}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-tertiary)]">
                <span className={`block h-full rounded-full ${strong ? "bg-warning" : "bg-accent"}`} style={{ width: `${Math.min(100, ((value - 0.5) / 2) * 100)}%` }} />
              </span>
              <span className="tabular text-right">×{formatDecimal(value)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function useTrends(districts: DistrictDTO[] | undefined) {
  const history = useRef(new Map<string, { value: number; at: number }>());
  const [trends, setTrends] = useState<Map<string, number>>(new Map());
  useEffect(() => {
    if (!districts) return;
    const now = Date.now();
    const next = new Map<string, number>();
    for (const d of districts) {
      const past = history.current.get(d.id);
      if (!past || now - past.at > 20000) history.current.set(d.id, { value: d.satisfactionScore, at: now });
      next.set(d.id, past ? d.satisfactionScore - past.value : 0);
    }
    setTrends(next);
  }, [districts]);
  return trends;
}

export function DistrictsMoodPanel() {
  const districts = useLive((s) => s.telemetry?.districts);
  const citySatisfaction = useLive((s) => s.telemetry?.rating.citySatisfaction);
  const [expanded, setExpanded] = useState(false);
  const trends = useTrends(districts);

  const shown = useMemo(() => {
    const list = [...(districts ?? [])];
    if (expanded) return list;
    return list.sort((a, b) => b.populationWeight - a.populationWeight).slice(0, 6);
  }, [districts, expanded]);

  return (
    <section className="panel flex min-h-0 shrink-0 flex-col p-4" aria-label="Nastroje dzielnic">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="panel-title">Nastroje dzielnic</h2>
        {citySatisfaction !== undefined && (
          <span className="text-xs text-muted">
            miasto <span className="tabular font-semibold text-foreground">{formatDecimal(citySatisfaction)}%</span>
          </span>
        )}
      </div>
      <ul className={`space-y-2.5 ${expanded ? "max-h-[38vh] overflow-y-auto pr-1" : ""}`}>
        {shown.map((district) => {
          const tone = satisfactionTone(district.satisfactionScore);
          const trend = trends.get(district.id) ?? 0;
          return (
            <li key={district.id}>
              <Tooltip delay={150}>
                <Tooltip.Trigger>
                  <div tabIndex={0} className="rounded-md outline-offset-4" aria-label={`${district.name}: ${Math.round(district.satisfactionScore)}%`}>
                    <ProgressBar value={district.satisfactionScore} size="sm" color={tone} aria-label={`${shortDistrict(district.name)} — zadowolenie ${Math.round(district.satisfactionScore)}%`}>
                      <div className="flex w-full items-baseline gap-2 text-sm">
                        <span className="tabular w-7 text-[11px] text-muted">{districtNumeral(district.name)}</span>
                        <span className="flex-1 truncate">{shortDistrict(district.name)}</span>
                        {Math.abs(trend) >= 0.3 &&
                          (trend > 0 ? (
                            <MoveUp className="size-3 text-success" aria-label="rośnie" />
                          ) : (
                            <MoveDown className="size-3 text-danger" aria-label="spada" />
                          ))}
                        <span className={`tabular font-semibold ${tone === "danger" ? "text-danger" : tone === "warning" ? "text-warning" : ""}`}>
                          {Math.round(district.satisfactionScore)}%
                        </span>
                      </div>
                      <ProgressBar.Track>
                        <ProgressBar.Fill />
                      </ProgressBar.Track>
                    </ProgressBar>
                  </div>
                </Tooltip.Trigger>
                <Tooltip.Content placement="right">
                  <WeightsTooltip district={district} />
                </Tooltip.Content>
              </Tooltip>
            </li>
          );
        })}
      </ul>
      {districts && districts.length > 6 && (
        <Button size="sm" variant="ghost" className="mt-2 -mb-1 self-start text-muted" onPress={() => setExpanded((e) => !e)}>
          {expanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          {expanded ? "Pokaż 6 największych" : `Wszystkie dzielnice (${districts.length})`}
        </Button>
      )}
    </section>
  );
}
