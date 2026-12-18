"use client";

import { useEffect } from "react";
import { api, keys, prependComment, revalidate, revalidatePreview, upsertRecommendation } from "@/lib/api";
import { notify } from "@/lib/notify";
import { createStompClient } from "@/lib/stompClient";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import type {
  CitizenCommentDTO,
  DispatchFeedEventDTO,
  DispatchRecommendationDTO,
  SandboxUiCommand,
  TelemetrySnapshotDTO,
} from "@/types/diskrak";

const EVENT_TITLES: Partial<Record<DispatchFeedEventDTO["kind"], string>> = {
  INCIDENT_STARTED: "Zdarzenie w sieci",
  INCIDENT_RESOLVED: "Zdarzenie zakończone",
  RECOMMENDATION_CREATED: "Nowa karta asystenta",
  VEHICLE_PURCHASED: "Sklep taborowy",
  STOP_BUILT: "Kreator sieci",
  ROUTE_CREATED: "Kreator sieci",
  DRIVER_RECRUITED: "Kadry",
  DRIVER_DISMISSED: "Kadry",
  DRIVER_ON_BREAK: "Tachograf",
  GAME_SAVED: "Zapis gry",
  GAME_LOADED: "Wczytano grę",
  RANK_CHANGED: "Ranga dyspozytora",
  BUDGET_ALERT: "Budżet",
};

function handleEvent(event: DispatchFeedEventDTO) {
  switch (event.kind) {
    case "INCIDENT_STARTED":
    case "INCIDENT_RESOLVED":
      revalidate(keys.recommendations);
      revalidatePreview();
      break;
    case "RECOMMENDATION_CREATED":
    case "RECOMMENDATION_APPROVED":
    case "RECOMMENDATION_REJECTED":
    case "RECOMMENDATION_ROLLED_BACK":
      revalidate(keys.recommendations, keys.drivers, keys.routes);
      revalidatePreview();
      break;
    case "VEHICLE_PURCHASED":
      revalidate(keys.depots, keys.transactions);
      break;
    case "STOP_BUILT":
      revalidate(keys.topology, keys.routes, keys.transactions);
      revalidatePreview();
      break;
    case "ROUTE_CREATED":
      revalidate(keys.routes, keys.drivers);
      break;
    case "DRIVER_RECRUITED":
    case "DRIVER_DISMISSED":
    case "DRIVER_ON_BREAK":
      revalidate(keys.drivers, keys.transactions);
      break;
    case "GAME_SAVED":
      revalidate(keys.saves);
      break;
    case "GAME_LOADED":
      revalidate(
        keys.topology,
        keys.routes,
        keys.recommendations,
        keys.drivers,
        keys.spotted,
        keys.saves,
        keys.transactions,
        keys.depots,
        keys.analytics,
      );
      revalidatePreview();
      break;
    default:
      break;
  }
  if (event.kind === "RECOMMENDATION_APPROVED" || event.kind === "RECOMMENDATION_REJECTED" || event.kind === "RECOMMENDATION_ROLLED_BACK") {
    return;
  }
  const title = EVENT_TITLES[event.kind] ?? "DisKrak";
  notify(event.tone, title, event.message, event.tone === "danger" ? 7000 : 4500);
}

function handleUiCommand(command: SandboxUiCommand) {
  const ui = useUi.getState();
  switch (command.action) {
    case "tab":
      ui.setLeftTab(command.tab);
      if (!ui.leftOpen) ui.toggleLeft();
      break;
    case "open":
      ui.openModal(command.modal);
      break;
    case "close":
      ui.openModal(null);
      break;
    case "previewRoute":
      ui.setNetworkSection("preview");
      ui.previewRoute(command.routeId);
      break;
    case "openDriver":
      ui.selectDriver(command.driverId);
      break;
    case "flyTo":
      ui.requestFlyTo(command.coordinates, command.zoom ?? 15);
      break;
    case "highlightRecommendation":
      ui.highlightRecommendation(command.recommendationId);
      break;
    case "toast":
      notify(command.tone ?? "info", "Sterowanie z terminala", command.message);
      break;
  }
}

export function useLiveConnection() {
  useEffect(() => {
    const live = useLive.getState();
    let wsAlive = false;
    let disposed = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const poll = async () => {
      if (wsAlive || disposed) return;
      try {
        const snapshot = await api.state();
        if (disposed || wsAlive) return;
        useLive.getState().setTelemetry(snapshot);
        useLive.getState().setStatus("polling");
      } catch {
        if (!disposed && !wsAlive) useLive.getState().setStatus("offline");
      }
    };

    const topics: Record<string, (payload: unknown) => void> = {
      "/topic/telemetry": (payload) => {
        if (disposed) return;
        useLive.getState().setTelemetry(payload as TelemetrySnapshotDTO);
        if (useLive.getState().status !== "live") useLive.getState().setStatus("live");
      },
      "/topic/spotted": (payload) => prependComment(payload as CitizenCommentDTO),
      "/topic/recommendations": (payload) => upsertRecommendation(payload as DispatchRecommendationDTO),
      "/topic/events": (payload) => handleEvent(payload as DispatchFeedEventDTO),
    };
    if (live.sandbox) topics["/topic/sandbox/ui"] = (payload) => handleUiCommand(payload as SandboxUiCommand);

    const client = createStompClient(topics, {
      onConnect: () => {
        if (disposed) return;
        wsAlive = true;
        useLive.getState().setStatus("live");
      },
      onDisconnect: () => {
        if (disposed) return;
        wsAlive = false;
        void poll();
      },
    });

    void poll();
    pollTimer = setInterval(() => void poll(), 2000);

    return () => {
      disposed = true;
      if (pollTimer) clearInterval(pollTimer);
      void client.deactivate();
    };
  }, []);
}
