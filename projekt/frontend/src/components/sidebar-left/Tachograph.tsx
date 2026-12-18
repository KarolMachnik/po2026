"use client";

import { Label, ProgressBar, ProgressCircle } from "@heroui/react";
import { formatHm } from "@/lib/format";
import type { DriverCardDTO } from "@/types/diskrak";

function tone(ratio: number) {
  if (ratio >= 0.93) return "danger" as const;
  if (ratio >= 0.8) return "warning" as const;
  return "success" as const;
}

export function Tachograph({ driver }: { driver: DriverCardDTO }) {
  const continuousRatio = driver.continuousDrivingMinutes / driver.maxContinuousMinutes;
  const shiftLimit = driver.standardShiftMinutes + driver.maxOvertimeMinutes;
  const shiftRatio = driver.totalShiftMinutesToday / shiftLimit;
  const standardMark = (driver.standardShiftMinutes / shiftLimit) * 100;
  const overtime = driver.totalShiftMinutesToday > driver.standardShiftMinutes;
  const continuousTone = tone(continuousRatio);
  const ringColor = continuousTone === "danger" ? "stroke-danger" : continuousTone === "warning" ? "stroke-warning" : "stroke-success";

  return (
    <div className="grid grid-cols-[136px_1fr] items-center gap-4">
      <ProgressCircle
        aria-label="Jazda ciągła"
        value={Math.min(driver.continuousDrivingMinutes, driver.maxContinuousMinutes)}
        maxValue={driver.maxContinuousMinutes}
        className="relative size-[136px]"
      >
        <ProgressCircle.Track strokeWidth={3.2} viewBox="0 0 36 36" className="size-full">
          <ProgressCircle.TrackCircle cx={18} cy={18} r={15.6} strokeWidth={3.2} className="stroke-[var(--surface-tertiary)]" />
          <ProgressCircle.FillCircle cx={18} cy={18} r={15.6} strokeWidth={3.2} className={ringColor} />
        </ProgressCircle.Track>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className={`readout text-2xl leading-none font-bold ${continuousTone === "danger" ? "text-danger" : continuousTone === "warning" ? "text-warning" : ""}`}>
              {formatHm(driver.continuousDrivingMinutes)}
            </p>
            <p className="tabular mt-1 text-xs text-muted">/ {formatHm(driver.maxContinuousMinutes)}</p>
            <p className="mt-0.5 text-[10px] uppercase tracking-wider text-muted">jazda ciągła</p>
          </div>
        </div>
      </ProgressCircle>

      <div className="space-y-3">
        <ProgressBar
          aria-label="Zmiana dzienna"
          value={Math.min(driver.totalShiftMinutesToday, shiftLimit)}
          maxValue={shiftLimit}
          size="md"
          color={shiftRatio >= 0.97 ? "danger" : overtime ? "warning" : "accent"}
        >
          <div className="flex w-full items-baseline justify-between text-xs">
            <Label className="text-muted">Zmiana</Label>
            <span className="tabular">
              <span className="font-semibold">{formatHm(driver.totalShiftMinutesToday)}</span> / {formatHm(driver.standardShiftMinutes)}
            </span>
          </div>
          <ProgressBar.Track className="relative overflow-visible">
            <ProgressBar.Fill />
            <span className="absolute -top-1 -bottom-1 w-0.5 rounded bg-foreground/80" style={{ left: `${standardMark}%` }} aria-hidden />
          </ProgressBar.Track>
        </ProgressBar>
        <p className="-mt-1.5 text-[11px] text-muted">{overtime ? "Nadgodziny — stawka ×1,5, limit 10 h" : "Za kreską: nadgodziny (maks. 2 h)"}</p>
        {driver.currentState === "ON_MANDATORY_BREAK" && (
          <p className="rounded-lg bg-accent/12 px-2.5 py-1.5 text-xs text-accent">Przerwa — zostało {driver.mandatoryBreakRemainingMinutes} min</p>
        )}
        {driver.requiresImmediateBreak && driver.currentState !== "ON_MANDATORY_BREAK" && (
          <p className="rounded-lg bg-danger/12 px-2.5 py-1.5 text-xs text-danger">Limit 4,5 h przekroczony — wymagana przerwa</p>
        )}
      </div>
    </div>
  );
}
