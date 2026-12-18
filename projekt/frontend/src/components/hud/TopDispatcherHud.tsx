"use client";

import { Button, Chip, ProgressBar, Separator, ToggleButton, ToggleButtonGroup, Tooltip } from "@heroui/react";
import { ChartColumn, ChevronDown, Pause, Save, ShoppingCart, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { changeSpeed } from "@/hooks/useHotkeys";
import { formatDecimal, formatNumber, formatPln, formatSignedPln } from "@/lib/format";
import { RANK_LABEL, RANK_THRESHOLDS, satisfactionTone } from "@/lib/labels";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import type { SimulationSpeed } from "@/types/diskrak";
import { ActionMenu } from "../ui/ActionMenu";
import { LogoMark } from "../ui/Logo";
import { ConnectionIndicator } from "./ConnectionIndicator";

function dayPhase(clock: string) {
  const hour = Number(clock.slice(0, 2));
  if (hour >= 7 && hour < 9) return { label: "Szczyt poranny", tone: "warning" as const };
  if (hour >= 15 && hour < 18) return { label: "Szczyt popołudniowy", tone: "warning" as const };
  if (hour >= 22 || hour < 5) return { label: "Komunikacja nocna", tone: "default" as const };
  return { label: "Poza szczytem", tone: "default" as const };
}

function Readout({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex shrink-0 flex-col justify-center">
      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</span>
      {children}
    </div>
  );
}

export function TopDispatcherHud() {
  const telemetry = useLive((s) => s.telemetry);
  const openModal = useUi((s) => s.openModal);
  const budget = telemetry?.budget;
  const rating = telemetry?.rating;
  const clock = telemetry?.simulatedClock ?? "--:--:--";
  const speed = telemetry?.speed ?? "PAUSED";
  const phase = dayPhase(clock);
  const nextRank = rating ? RANK_THRESHOLDS.find((r) => r.from > rating.overallScore) : undefined;
  const hourly = budget?.hourlyBalancePln ?? 0;
  const scoreTone = rating ? satisfactionTone(rating.overallScore) : "default";

  return (
    <header className="absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-7 whitespace-nowrap border-b border-border bg-hud px-6 backdrop-blur-md">
      <div className="flex shrink-0 items-center gap-2.5">
        <LogoMark />
        <div className="flex items-baseline gap-1.5">
          <span className="readout text-xl font-bold tracking-tight">DisKrak</span>
        </div>
      </div>

      <Separator orientation="vertical" className="h-8" />

      <Readout label="Budżet">
        <div className="flex items-center gap-2">
          <Wallet className="size-4 text-warning" aria-hidden />
          <span className="readout text-lg font-semibold">{budget ? formatPln(budget.balancePln) : "—"}</span>
          {budget && (
            <Tooltip delay={300}>
              <Tooltip.Trigger>
                <Chip size="sm" variant="soft" color={hourly >= 0 ? "success" : "danger"} className="tabular">
                  {hourly >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                  <Chip.Label>{formatSignedPln(hourly)}/h</Chip.Label>
                </Chip>
              </Tooltip.Trigger>
              <Tooltip.Content placement="bottom">Bilans ostatniej godziny gry: bilety, dotacja, energia i płace</Tooltip.Content>
            </Tooltip>
          )}
        </div>
      </Readout>

      <Separator orientation="vertical" className="h-8" />

      <Tooltip delay={200}>
        <Tooltip.Trigger>
          <div className="flex shrink-0 items-center gap-3" tabIndex={0} aria-label="Ocena dyspozytora">
            <Readout label="Ocena dyspozytora">
              <div className="flex items-center gap-2">
                <span className="readout text-lg font-semibold">{rating ? `${formatDecimal(rating.overallScore)}%` : "—"}</span>
                <ProgressBar
                  aria-label="Ocena 0–100"
                  value={rating?.overallScore ?? 0}
                  size="sm"
                  color={scoreTone === "default" ? "accent" : scoreTone}
                  className="w-24 xl:w-28"
                >
                  <ProgressBar.Track>
                    <ProgressBar.Fill />
                  </ProgressBar.Track>
                </ProgressBar>
              </div>
            </Readout>
            {rating && (
              <Chip size="sm" variant="secondary" color="accent" className="hidden xl:inline-flex">
                {RANK_LABEL[rating.rank]}
              </Chip>
            )}
          </div>
        </Tooltip.Trigger>
        <Tooltip.Content placement="bottom" className="max-w-xs">
          {rating ? (
            <div className="space-y-1 py-1 text-sm">
              <p className="font-semibold">{RANK_LABEL[rating.rank]}</p>
              <p className="text-muted">
                Zadowolenie miasta {formatDecimal(rating.citySatisfaction)}% · XP {formatNumber(rating.experiencePoints)}
              </p>
              <p className="text-muted">Dotacja miejska: {formatPln(rating.hourlySubsidyPln)} na godzinę gry</p>
              {nextRank && (
                <p className="text-muted">
                  Do awansu ({RANK_LABEL[nextRank.rank]}): {formatDecimal(nextRank.from - rating.overallScore)} pkt
                </p>
              )}
            </div>
          ) : (
            "Brak danych z symulacji"
          )}
        </Tooltip.Content>
      </Tooltip>

      <div className="ml-auto flex items-center gap-5">
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end leading-none">
            <span className="readout text-2xl font-semibold" aria-label="Zegar symulacji">
              {clock.slice(0, 5)}
              <span className="text-base text-muted">{clock.slice(5)}</span>
            </span>
            <span className={`mt-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${phase.tone === "warning" ? "text-warning" : "text-muted"}`}>
              {phase.label}
            </span>
          </div>
          <ToggleButtonGroup
            aria-label="Prędkość symulacji"
            selectionMode="single"
            disallowEmptySelection
            size="sm"
            selectedKeys={[speed]}
            onSelectionChange={(keys) => {
              const next = [...keys][0] as SimulationSpeed | undefined;
              if (next && next !== speed) void changeSpeed(next);
            }}
          >
            <ToggleButton id="PAUSED" aria-label="Pauza (spacja)">
              <Pause className="size-3.5" />
            </ToggleButton>
            <ToggleButton id="NORMAL_1X" aria-label="Prędkość 1×">
              <ToggleButtonGroup.Separator />
              1×
            </ToggleButton>
            <ToggleButton id="FAST_5X" aria-label="Prędkość 5×">
              <ToggleButtonGroup.Separator />
              5×
            </ToggleButton>
            <ToggleButton id="ULTRA_15X" aria-label="Prędkość 15×">
              <ToggleButtonGroup.Separator />
              15×
            </ToggleButton>
          </ToggleButtonGroup>
        </div>

        <Separator orientation="vertical" className="h-8" />

        <ActionMenu
          placement="bottom end"
          width={236}
          trigger={
            <Button size="sm" variant="secondary" aria-label="Narzędzia dyspozytora" className="gap-1.5">
              <span className="hidden min-[1500px]:inline">Narzędzia</span>
              <ChevronDown className="size-4" />
            </Button>
          }
          items={[
            { key: "shop", label: "Sklep taborowy", icon: <ShoppingCart className="size-4" />, hint: "T", onSelect: () => openModal("shop") },
            { key: "analytics", label: "Słupki i analityka", icon: <ChartColumn className="size-4" />, hint: "R", onSelect: () => openModal("analytics") },
            { key: "saves", label: "Zapisz / wczytaj", icon: <Save className="size-4" />, hint: "Z", onSelect: () => openModal("saves") },
          ]}
        />

        <Separator orientation="vertical" className="h-8" />
        <ConnectionIndicator />
      </div>
    </header>
  );
}
