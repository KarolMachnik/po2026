"use client";

import { BusFront, Building2, Crosshair, IdCard, Info, LocateFixed, Plus, Route, Siren, SquareCheckBig } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { api, useTopology } from "@/lib/api";
import { notifyError } from "@/lib/notify";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";

const KRAKOW_CENTER = { lat: 50.0647, lng: 19.945 };

interface Item {
  key: string;
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
}

export function MapContextMenu() {
  const menu = useUi((s) => s.contextMenu);
  const close = useUi((s) => s.closeContextMenu);
  const ui = useUi;
  const telemetry = useLive((s) => s.telemetry);
  const { data: topology } = useTopology();
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    if (!menu) {
      setPos(null);
      return;
    }
    const el = ref.current;
    const w = el?.offsetWidth ?? 232;
    const h = el?.offsetHeight ?? 200;
    const pad = 12;
    const x = Math.min(menu.x, window.innerWidth - w - pad);
    const y = Math.min(menu.y, window.innerHeight - h - pad);
    setPos({ x: Math.max(pad, x), y: Math.max(pad, y) });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("mousedown", onDown, true);
    window.addEventListener("wheel", close, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown, true);
      window.removeEventListener("wheel", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu, close]);

  if (!menu) return null;

  const run = (fn: () => void) => () => {
    fn();
    close();
  };

  let title = "";
  let items: Item[] = [];
  const target = menu.target;

  if (target.kind === "vehicle") {
    const vehicle = telemetry?.vehicles.find((v) => v.id === target.id);
    title = vehicle ? `${vehicle.sideNumber} · linia ${vehicle.lineNumber ?? "—"}` : "Pojazd";
    items = [
      { key: "inspect", label: "Szczegóły pojazdu", icon: <Info className="size-4" />, onSelect: run(() => ui.getState().focusVehicle(target.id)) },
      {
        key: "locate",
        label: "Namierz na mapie",
        icon: <LocateFixed className="size-4" />,
        disabled: !vehicle,
        onSelect: run(() => vehicle && ui.getState().requestFlyTo(vehicle.position, 16)),
      },
      {
        key: "driver",
        label: "Karta kierowcy",
        icon: <IdCard className="size-4" />,
        disabled: !vehicle?.driverId,
        onSelect: run(() => {
          if (!vehicle?.driverId) return;
          ui.getState().setLeftTab("drivers");
          ui.getState().selectDriver(vehicle.driverId);
        }),
      },
    ];
  } else if (target.kind === "stop") {
    const stop = topology?.stops.find((s) => s.id === target.id);
    title = stop?.name ?? "Przystanek";
    items = [
      {
        key: "line",
        label: "Dodaj do nowej linii",
        icon: <Route className="size-4" />,
        onSelect: run(() => {
          ui.getState().setLeftTab("network");
          ui.getState().setNetworkSection("line");
          ui.getState().addDraftStop(target.id);
        }),
      },
      {
        key: "center",
        label: "Wyśrodkuj tutaj",
        icon: <Crosshair className="size-4" />,
        disabled: !stop,
        onSelect: run(() => stop && ui.getState().requestFlyTo(stop.coordinates, 16)),
      },
    ];
  } else if (target.kind === "incident") {
    const incident = telemetry?.activeIncidents.find((i) => i.id === target.id);
    title = incident?.title ?? "Zdarzenie";
    items = [
      {
        key: "show",
        label: "Pokaż zdarzenie",
        icon: <LocateFixed className="size-4" />,
        disabled: !incident,
        onSelect: run(() => incident && ui.getState().requestFlyTo(incident.epicenter, 16)),
      },
      {
        key: "resolve",
        label: "Zakończ zdarzenie",
        icon: <SquareCheckBig className="size-4" />,
        danger: true,
        onSelect: run(() => {
          void api.resolveIncident(target.id).catch((e) => notifyError(e, "Nie zakończono zdarzenia"));
        }),
      },
    ];
  } else {
    title = "Mapa";
    items = [
      { key: "center", label: "Wyśrodkuj na Krakowie", icon: <Crosshair className="size-4" />, onSelect: run(() => ui.getState().requestFlyTo(KRAKOW_CENTER, 13)) },
      {
        key: "build",
        label: "Tryb budowy przystanku",
        icon: <Plus className="size-4" />,
        onSelect: run(() => {
          ui.getState().setLeftTab("network");
          ui.getState().setNetworkSection("stop");
        }),
      },
      { key: "panel", label: "Dzielnice i zdarzenia", icon: <Building2 className="size-4" />, onSelect: run(() => ui.getState().setLeftTab("city")) },
    ];
  }

  const Marker = target.kind === "incident" ? Siren : target.kind === "stop" ? BusFront : Info;

  return (
    <div
      ref={ref}
      role="menu"
      className="panel fixed z-[1000] w-[232px] overflow-hidden p-1.5"
      style={{ left: pos?.x ?? menu.x, top: pos?.y ?? menu.y, visibility: pos ? "visible" : "hidden" }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="flex items-center gap-2 px-2.5 pt-1.5 pb-2">
        <Marker className="size-3.5 shrink-0 text-muted" />
        <span className="truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{title}</span>
      </div>
      <div className="flex flex-col gap-0.5">
        {items.map((item) => (
          <button key={item.key} type="button" disabled={item.disabled} onClick={item.onSelect} className={`menu-item ${item.danger ? "menu-item--danger" : ""}`}>
            <span className="menu-item__icon">{item.icon}</span>
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
