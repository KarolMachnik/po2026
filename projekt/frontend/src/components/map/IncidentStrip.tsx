"use client";

import { Button, Tooltip } from "@heroui/react";
import { Siren } from "lucide-react";
import { formatMinutes } from "@/lib/format";
import { SEVERITY_LABEL, SPEED_MULTIPLIER } from "@/lib/labels";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";

export function IncidentStrip() {
  const incidents = useLive((s) => s.telemetry?.activeIncidents);
  const speed = useLive((s) => s.telemetry?.speed ?? "NORMAL_1X");
  const requestFlyTo = useUi((s) => s.requestFlyTo);
  if (!incidents || incidents.length === 0) return null;
  const multiplier = Math.max(1, SPEED_MULTIPLIER[speed]);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[500] flex flex-wrap justify-center gap-2">
      {incidents.map((incident) => {
        const progress = incident.totalTicks > 0 ? incident.remainingTicks / incident.totalTicks : 0;
        const minutesLeft = (incident.remainingTicks * 10 * multiplier) / 60;
        const critical = incident.severity === "CRITICAL" || incident.severity === "HIGH";
        return (
          <Tooltip key={incident.id} delay={250}>
            <Tooltip.Trigger>
              <Button
                variant="secondary"
                onPress={() => requestFlyTo(incident.epicenter, 16)}
                className={`pointer-events-auto relative h-10 overflow-hidden rounded-xl border pr-4 pl-3 shadow-lg ${
                  critical ? "border-danger/60 bg-[oklch(0.25_0.06_20/0.92)]" : "border-warning/50 bg-[oklch(0.24_0.04_70/0.9)]"
                }`}
              >
                <Siren className={`size-4 ${critical ? "text-danger" : "text-warning"}`} />
                <span className="readout text-sm font-semibold uppercase tracking-wide">{incident.title}</span>
                <span className="text-xs text-muted">{SEVERITY_LABEL[incident.severity]} · ~{formatMinutes(minutesLeft)}</span>
                <span
                  className={`absolute bottom-0 left-0 h-0.5 ${critical ? "bg-danger" : "bg-warning"}`}
                  style={{ width: `${Math.max(0, Math.min(100, progress * 100))}%`, transition: "width 500ms linear" }}
                />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content placement="bottom" className="max-w-sm">
              <p className="text-sm">{incident.description}</p>
              <ul className="mt-1 space-y-0.5 text-xs text-muted">
                {incident.effects.map((effect) => (
                  <li key={effect.description}>• {effect.description}</li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-muted">Kliknij, aby pokazać na mapie</p>
            </Tooltip.Content>
          </Tooltip>
        );
      })}
    </div>
  );
}
