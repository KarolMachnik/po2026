"use client";

import { useEffect } from "react";
import { api } from "@/lib/api";
import { notifyError } from "@/lib/notify";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import type { SimulationSpeed } from "@/types/diskrak";

export const HOTKEYS: { keys: string; label: string }[] = [
  { keys: "Spacja", label: "Pauza / wznów symulację" },
  { keys: "1 · 2 · 3", label: "Prędkość 1× · 5× · 15×" },
  { keys: "Q · W · E · D", label: "Asystent · Sieć · Kadry · Miasto" },
  { keys: "T", label: "Sklep taborowy" },
  { keys: "R", label: "Słupki i analityka" },
  { keys: "Z", label: "Zapis / wczytanie gry" },
  { keys: "Esc", label: "Anuluj tryb mapy, zamknij kartę" },
];

let lastSpeed: SimulationSpeed = "NORMAL_1X";

export async function changeSpeed(speed: SimulationSpeed) {
  const current = useLive.getState().telemetry?.speed;
  if (current && current !== "PAUSED") lastSpeed = current;
  try {
    await api.setSpeed(speed);
  } catch (error) {
    notifyError(error, "Nie zmieniono prędkości");
  }
}

export function togglePause() {
  const current = useLive.getState().telemetry?.speed ?? "NORMAL_1X";
  void changeSpeed(current === "PAUSED" ? lastSpeed : "PAUSED");
}

export function useHotkeys() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const ui = useUi.getState();
      if (ui.modal && event.key !== "Escape") return;
      switch (event.key) {
        case " ":
          if (target?.tagName === "BUTTON") return;
          event.preventDefault();
          togglePause();
          break;
        case "1":
          void changeSpeed("NORMAL_1X");
          break;
        case "2":
          void changeSpeed("FAST_5X");
          break;
        case "3":
          void changeSpeed("ULTRA_15X");
          break;
        case "q":
        case "Q":
          ui.setLeftTab("assistant");
          break;
        case "w":
        case "W":
          ui.setLeftTab("network");
          break;
        case "e":
        case "E":
          ui.setLeftTab("drivers");
          break;
        case "d":
        case "D":
          ui.setLeftTab("city");
          break;
        case "t":
        case "T":
          ui.openModal("shop");
          break;
        case "r":
        case "R":
          ui.openModal("analytics");
          break;
        case "z":
        case "Z":
          ui.openModal("saves");
          break;
        case "Escape":
          if (ui.pendingStop) ui.setPendingStop(null);
          else if (ui.selectedDriverId) ui.selectDriver(null);
          else if (ui.highlightedRecommendationId) ui.highlightRecommendation(null);
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
