"use client";

import { WifiOff } from "lucide-react";
import { useLive } from "@/store/live";

export function ConnectionBanner() {
  const status = useLive((s) => s.status);
  const hasData = useLive((s) => s.telemetry !== null);
  const sandbox = useLive((s) => s.sandbox);
  if (status !== "offline") return null;
  return (
    <div className="pointer-events-none absolute inset-0 top-14 z-[700] grid place-items-center">
      <div className={`panel pointer-events-auto max-w-md p-6 text-center ${hasData ? "" : "bg-[var(--panel-strong)]"}`}>
        <WifiOff className="mx-auto size-8 text-danger" aria-hidden />
        <h2 className="readout mt-3 text-xl font-semibold">Brak połączenia z dyspozytornią</h2>
        <p className="mt-2 text-sm text-muted">
          Frontend próbuje co 2 sekundy. {hasData ? "Widzisz ostatni znany stan sieci." : "Mapa ruszy, gdy backend odpowie."}
        </p>
        <div className="mt-4 rounded-lg bg-[var(--surface-secondary)] p-3 text-left text-xs leading-relaxed text-muted">
          {sandbox ? (
            <>
              Makieta: w katalogu <code className="text-foreground">frontend</code> uruchom <code className="text-foreground">npm run sandbox</code>.
            </>
          ) : (
            <>
              Backend: <code className="text-foreground">docker compose up -d</code>, potem <code className="text-foreground">./mvnw spring-boot:run</code>.
              <br />
              Bez backendu: <code className="text-foreground">npm run sandbox</code> uruchamia makietę z symulacją.
            </>
          )}
        </div>
      </div>
    </div>
  );
}
