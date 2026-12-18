"use client";

import { Button, ScrollShadow, Skeleton } from "@heroui/react";
import { Bot, CircleCheck, CircleX, Sparkles, Undo2 } from "lucide-react";
import { useMemo, useState } from "react";
import { api, useRecommendations } from "@/lib/api";
import { formatCompactPln, plural } from "@/lib/format";
import { notify, notifyError } from "@/lib/notify";
import { selectIncidents, useLive } from "@/store/live";
import type { DispatchRecommendationDTO } from "@/types/diskrak";
import { EmptyState, PanelHeader, SectionTitle } from "../ui/PanelHeader";
import { RecommendationCard } from "./RecommendationCard";

function HistoryRow({ recommendation, latest }: { recommendation: DispatchRecommendationDTO; latest: boolean }) {
  const [pending, setPending] = useState(false);
  const approved = recommendation.status === "APPROVED";
  const undo = async () => {
    setPending(true);
    try {
      await api.undo(recommendation.id);
      notify("warning", "Decyzja cofnięta", recommendation.title);
    } catch (error) {
      notifyError(error, "Nie cofnięto decyzji");
    } finally {
      setPending(false);
    }
  };
  return (
    <li className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 ${approved ? "bg-[var(--surface-secondary)]" : "opacity-60"}`}>
      {recommendation.status === "APPROVED" && <CircleCheck className="size-4 shrink-0 text-success" aria-label="Zatwierdzona" />}
      {recommendation.status === "ROLLED_BACK" && <Undo2 className="size-4 shrink-0 text-warning" aria-label="Cofnięta" />}
      {recommendation.status === "REJECTED" && <CircleX className="size-4 shrink-0 text-muted" aria-label="Odrzucona" />}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium">{recommendation.title}</p>
        <p className="text-[11px] text-muted">
          <span className="tabular">{recommendation.resolvedAtClock ?? recommendation.createdAtClock}</span>
          {" · "}
          {recommendation.status === "APPROVED" ? "wykonano" : recommendation.status === "ROLLED_BACK" ? "cofnięto" : "odrzucono"}
          {recommendation.totalCost > 0 ? ` · ${formatCompactPln(recommendation.totalCost)}` : ""}
          {latest ? " · ostatni rozkaz" : ""}
        </p>
      </div>
      {approved && (
        <Button size="sm" variant="tertiary" onPress={undo} isPending={pending}>
          <Undo2 className="size-3.5" />
          Cofnij
        </Button>
      )}
    </li>
  );
}

export function AiAssistantTab() {
  const { data, isLoading } = useRecommendations();
  const incidents = useLive(selectIncidents);

  const { pending, history, analyzing } = useMemo(() => {
    const list = data ?? [];
    const pendingList = list
      .filter((r) => r.status === "PENDING")
      .sort((a, b) => {
        const severity = { CRITICAL: 3, HIGH: 2, MEDIUM: 1, LOW: 0 };
        return severity[b.severity] - severity[a.severity] || b.confidenceScore - a.confidenceScore;
      });
    const historyList = list.filter((r) => r.status !== "PENDING").slice(0, 10);
    const covered = new Set(list.map((r) => r.incidentId).filter(Boolean));
    return { pending: pendingList, history: historyList, analyzing: incidents.filter((i) => !covered.has(i.id) && i.scenarioType !== null) };
  }, [data, incidents]);

  const latestApproved = history.find((r) => r.status === "APPROVED")?.id;

  return (
    <>
      <PanelHeader
        title="Asystent AI"
        meta={pending.length > 0 ? `${pending.length} ${plural(pending.length, "karta czeka", "karty czekają", "kart czeka")} na decyzję` : "Monitoruje sieć, tachografy i takt linii"}
      />
      <ScrollShadow className="min-h-0 flex-1 px-3 py-3" size={32}>
        <div className="space-y-3">
          {analyzing.map((incident) => (
            <div key={incident.id} className="card-quiet rounded-[14px] p-3.5" aria-live="polite">
              <p className="flex items-center gap-2 text-sm">
                <Sparkles className="size-4 animate-pulse text-accent" />
                Analizuję: <span className="font-semibold">{incident.title}</span>
              </p>
              <div className="mt-3 space-y-2">
                <Skeleton className="h-3 w-4/5 rounded" />
                <Skeleton className="h-3 w-3/5 rounded" />
                <Skeleton className="h-2 w-full rounded" />
              </div>
            </div>
          ))}

          {isLoading && !data && (
            <div className="space-y-3">
              <Skeleton className="h-40 rounded-[14px]" />
              <Skeleton className="h-40 rounded-[14px]" />
            </div>
          )}

          {pending.map((recommendation) => (
            <RecommendationCard
              key={recommendation.id}
              recommendation={recommendation}
              incident={incidents.find((i) => i.id === recommendation.incidentId)}
            />
          ))}

          {data && pending.length === 0 && analyzing.length === 0 && incidents.length > 0 && (
            <EmptyState icon={<Bot className="size-5" />} title="Wszystkie karty rozpatrzone">
              {incidents.length === 1 ? "Trwa jedno zdarzenie" : `Trwa zdarzeń: ${incidents.length}`} — asystent wystawi nową kartę, jeśli sytuacja się zmieni albo cofniesz decyzję.
            </EmptyState>
          )}
          {data && pending.length === 0 && analyzing.length === 0 && incidents.length === 0 && (
            <EmptyState icon={<Bot className="size-5" />} title="Brak anomalii w sieci">
              Asystent wystawi kartę, gdy coś się wydarzy: blokada torowiska, zmęczony kierowca albo stadne kursowanie. Wywołaj scenariusz z prawego panelu, żeby to sprawdzić.
            </EmptyState>
          )}
        </div>

        {history.length > 0 && (
          <section className="mt-5">
            <SectionTitle>Wykonane rozkazy</SectionTitle>
            <ul className="space-y-1.5">
              {history.map((recommendation) => (
                <HistoryRow key={recommendation.id} recommendation={recommendation} latest={recommendation.id === latestApproved} />
              ))}
            </ul>
          </section>
        )}
      </ScrollShadow>
    </>
  );
}
