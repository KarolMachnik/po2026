import { create } from "zustand";
import type { IncidentDTO, TelemetrySnapshotDTO } from "@/types/diskrak";

const NO_INCIDENTS: IncidentDTO[] = [];

export const selectIncidents = (s: { telemetry: TelemetrySnapshotDTO | null }) => s.telemetry?.activeIncidents ?? NO_INCIDENTS;

export type ConnectionStatus = "connecting" | "live" | "polling" | "offline";

interface LiveState {
  telemetry: TelemetrySnapshotDTO | null;
  status: ConnectionStatus;
  lastUpdate: number;
  sandbox: boolean;
  setTelemetry: (telemetry: TelemetrySnapshotDTO) => void;
  setStatus: (status: ConnectionStatus) => void;
}

export const useLive = create<LiveState>((set) => ({
  telemetry: null,
  status: "connecting",
  lastUpdate: 0,
  sandbox: process.env.NEXT_PUBLIC_DISKRAK_SANDBOX === "1",
  setTelemetry: (telemetry) => set({ telemetry, lastUpdate: Date.now() }),
  setStatus: (status) => set({ status }),
}));
