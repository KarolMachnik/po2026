"use client";

import { Button, Chip, Label, ProgressBar, Tooltip } from "@heroui/react";
import { BusFront, Check, ChevronDown, Hand, LocateFixed, Repeat, Shuffle, Siren, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { formatCompactPln, formatPln } from "@/lib/format";
import { notify, notifyError } from "@/lib/notify";
import { SEVERITY_LABEL, SEVERITY_TONE, STRATEGY_LABEL } from "@/lib/labels";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import type { DispatchCommandType, DispatchRecommendationDTO, IncidentDTO } from "@/types/diskrak";

const COMMAND_ICON: Record<DispatchCommandType, React.ReactNode> = {
  REROUTE_LINE: <Shuffle className="size-3.5 text-reroute" />,
  CREATE_TEMP_LINE: <BusFront className="size-3.5 text-bus" />,
  SWAP_FATIGUED_DRIVER: <Repeat className="size-3.5 text-accent" />,
  HOLD_VEHICLE_FOR_TACT: <Hand className="size-3.5 text-warning" />,
};

function parseImpacts(text: string) {
  return text
    .split(/,\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = /^(.*)\s([+−-][\d,]+%)$/.exec(part);
      return match ? { district: match[1], delta: match[2], positive: !match[2].startsWith("-") && !match[2].startsWith("−") } : { district: part, delta: "", positive: true };
    });
}

export function RecommendationCard({ recommendation, incident }: { recommendation: DispatchRecommendationDTO; incident?: IncidentDTO }) {
  const highlighted = useUi((s) => s.highlightedRecommendationId === recommendation.id);
  const hoverRecommendation = useUi((s) => s.hoverRecommendation);
  const highlightRecommendation = useUi((s) => s.highlightRecommendation);
  const requestFlyTo = useUi((s) => s.requestFlyTo);
  const requestFitBounds = useUi((s) => s.requestFitBounds);
  const balance = useLive((s) => s.telemetry?.budget.balancePln ?? 0);
  const [pending, setPending] = useState<"approve" | "reject" | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const alert = incident !== undefined && (recommendation.severity === "HIGH" || recommendation.severity === "CRITICAL");
  const shortfall = recommendation.totalCost - balance;
  const confidence = Math.round(recommendation.confidenceScore * 100);

  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [highlighted]);

  const showOnMap = () => {
    if (recommendation.previewPolyline.length > 1) requestFitBounds(recommendation.previewPolyline);
    else if (recommendation.focus) requestFlyTo(recommendation.focus, 16);
    highlightRecommendation(recommendation.id);
  };

  const run = async (kind: "approve" | "reject") => {
    setPending(kind);
    try {
      if (kind === "approve") {
        await api.approve(recommendation.id);
        notify("success", "Plan zatwierdzony", recommendation.title);
      } else {
        await api.reject(recommendation.id);
      }
      highlightRecommendation(null);
    } catch (error) {
      notifyError(error, kind === "approve" ? "Nie zatwierdzono planu" : "Nie odrzucono karty");
    } finally {
      setPending(null);
    }
  };

  return (
    <article
      ref={ref}
      onMouseEnter={() => hoverRecommendation(recommendation.id)}
      onMouseLeave={() => hoverRecommendation(null)}
      className={`card-enter rounded-[14px] p-3.5 transition-shadow duration-200 ${alert ? "card-alert" : "card-quiet"} ${
        highlighted ? "ring-2 ring-accent ring-offset-2 ring-offset-[var(--surface)]" : ""
      }`}
      aria-label={recommendation.title}
    >
      <div className="flex items-center gap-2">
        <Chip size="sm" variant="soft" color={SEVERITY_TONE[recommendation.severity]}>
          {SEVERITY_LABEL[recommendation.severity]}
        </Chip>
        <span className="truncate text-xs text-muted">{STRATEGY_LABEL[recommendation.strategy]}</span>
        <span className="tabular ml-auto text-xs text-muted">{recommendation.createdAtClock}</span>
        <Tooltip delay={300}>
          <Tooltip.Trigger>
            <Button size="sm" variant="ghost" isIconOnly aria-label="Pokaż plan na mapie" onPress={showOnMap} className="-mr-1 size-7 min-w-7">
              <LocateFixed className="size-4" />
            </Button>
          </Tooltip.Trigger>
          <Tooltip.Content>Pokaż plan na mapie</Tooltip.Content>
        </Tooltip>
      </div>

      <h3 className={`readout mt-2 text-[17px] leading-snug font-semibold ${alert ? "text-[oklch(0.86_0.08_25)]" : ""}`}>{recommendation.title}</h3>
      {incident && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-danger">
          <Siren className="size-3.5" />
          {incident.title}
        </p>
      )}
      <p className="mt-2 text-sm leading-snug text-foreground/85">{recommendation.aiJustification}</p>

      <ProgressBar value={confidence} size="sm" color={confidence >= 85 ? "success" : confidence >= 60 ? "accent" : "warning"} className="mt-3">
        <div className="flex w-full items-center justify-between text-xs">
          <Label className="text-muted">Pewność asystenta</Label>
          <span className="tabular font-semibold">{confidence}%</span>
        </div>
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>

      <button
        type="button"
        onClick={() => setShowDetails((v) => !v)}
        aria-expanded={showDetails}
        className="mt-2.5 flex w-full items-center justify-between rounded-lg px-1 py-1 text-xs text-muted transition-colors hover:text-foreground"
      >
        <span>{showDetails ? "Ukryj szczegóły planu" : `Szczegóły planu · ${recommendation.commands.length}`}</span>
        <ChevronDown className={`size-4 transition-transform ${showDetails ? "rotate-180" : ""}`} />
      </button>

      {showDetails && (
        <>
          <ul className="mt-1.5 space-y-1.5">
            {recommendation.commands.map((command, i) => (
              <li key={i} className="flex items-start gap-2 text-[13px] leading-snug">
                <span className="mt-0.5 shrink-0">{COMMAND_ICON[command.type]}</span>
                <span className="flex-1 text-foreground/90">{command.description}</span>
                {command.estimatedCostPln > 0 && <span className="tabular shrink-0 text-xs text-muted">{formatCompactPln(command.estimatedCostPln)}</span>}
              </li>
            ))}
          </ul>

          {recommendation.predictedDistrictImpact && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {parseImpacts(recommendation.predictedDistrictImpact).map((impact) => (
                <Chip key={impact.district} size="sm" variant="soft" color={impact.positive ? "success" : "danger"}>
                  {impact.district} <span className="tabular font-semibold">{impact.delta}</span>
                </Chip>
              ))}
            </div>
          )}
        </>
      )}

      <div className="mt-3.5 flex items-center gap-2 border-t border-separator pt-3">
        <div className="mr-auto leading-tight">
          <p className="text-[11px] uppercase tracking-wide text-muted">Koszt planu</p>
          <p className="tabular text-sm font-semibold">{recommendation.totalCost > 0 ? formatPln(recommendation.totalCost) : "bez kosztów"}</p>
        </div>
        <Button size="sm" variant="ghost" onPress={() => run("reject")} isPending={pending === "reject"} isDisabled={pending !== null}>
          <X className="size-4" />
          Odrzuć
        </Button>
        <Tooltip delay={200} isDisabled={shortfall <= 0}>
          <Tooltip.Trigger>
            <Button size="sm" variant="primary" onPress={() => run("approve")} isPending={pending === "approve"} isDisabled={pending !== null || shortfall > 0}>
              <Check className="size-4" />
              Zatwierdź plan
            </Button>
          </Tooltip.Trigger>
          <Tooltip.Content>Brakuje {formatPln(shortfall)} w budżecie</Tooltip.Content>
        </Tooltip>
      </div>
    </article>
  );
}
