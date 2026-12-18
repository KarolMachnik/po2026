"use client";

import { Chip, Tooltip } from "@heroui/react";
import { resolveWebSocketUrl } from "@/lib/stompClient";
import { useLive } from "@/store/live";

const STATUS = {
  live: { label: "Na żywo", className: "text-success", hint: "Telemetria przez WebSocket (STOMP) co 500 ms." },
  polling: { label: "REST", className: "text-warning", hint: "WebSocket niedostępny — odświeżam stan co 2 s przez REST." },
  connecting: { label: "Łączenie", className: "text-muted", hint: "Łączę się z backendem DisKrak…" },
  offline: { label: "Offline", className: "text-danger", hint: "Brak połączenia z backendem. Uruchom serwer lub makietę." },
};

export function ConnectionIndicator() {
  const status = useLive((s) => s.status);
  const sandbox = useLive((s) => s.sandbox);
  const info = STATUS[status];
  return (
    <Tooltip delay={200}>
      <Tooltip.Trigger>
        <div className="flex items-center gap-2" tabIndex={0} aria-label={`Połączenie: ${info.label}`}>
          <span className={`relative inline-flex size-2 rounded-full bg-current ${info.className} ${status === "live" ? "live-dot" : ""}`} />
          <span className={`readout hidden text-xs font-semibold uppercase tracking-[0.12em] md:inline ${info.className}`}>{info.label}</span>
          {sandbox && (
            <Chip size="sm" variant="soft" color="warning">
              Makieta
            </Chip>
          )}
        </div>
      </Tooltip.Trigger>
      <Tooltip.Content placement="bottom left" className="max-w-xs">
        <p className="text-sm">{info.hint}</p>
        <p className="mt-1 text-xs text-muted">{resolveWebSocketUrl()}</p>
        {sandbox && <p className="mt-1 text-xs text-warning">Tryb makiety: dane z symulatora epików 3–9, sterowanie: npm run ster</p>}
      </Tooltip.Content>
    </Tooltip>
  );
}
