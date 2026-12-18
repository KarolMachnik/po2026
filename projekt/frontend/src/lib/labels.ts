import type {
  DispatchCommandType,
  DispatcherRank,
  DriverState,
  IncidentEffectType,
  IncidentSeverity,
  LicenseType,
  ResolutionStrategyName,
  RouteType,
  ScenarioType,
  SimulationSpeed,
  VehicleCategory,
  VehicleStateName,
} from "@/types/diskrak";

export type Tone = "default" | "accent" | "success" | "warning" | "danger";

export const RANK_LABEL: Record<DispatcherRank, string> = {
  TRAINEE: "Stażysta",
  JUNIOR_DISPATCHER: "Młodszy dyspozytor",
  SHIFT_COMMANDER: "Kierownik zmiany",
  CHIEF_TRAFFIC_ENGINEER: "Główny inżynier ruchu",
  MPK_PRESIDENT: "Prezes MPK",
};

export const RANK_THRESHOLDS: { rank: DispatcherRank; from: number }[] = [
  { rank: "TRAINEE", from: 0 },
  { rank: "JUNIOR_DISPATCHER", from: 40 },
  { rank: "SHIFT_COMMANDER", from: 60 },
  { rank: "CHIEF_TRAFFIC_ENGINEER", from: 75 },
  { rank: "MPK_PRESIDENT", from: 85 },
];

export const SPEED_LABEL: Record<SimulationSpeed, string> = {
  PAUSED: "Pauza",
  NORMAL_1X: "1×",
  FAST_5X: "5×",
  ULTRA_15X: "15×",
};

export const SPEED_MULTIPLIER: Record<SimulationSpeed, number> = {
  PAUSED: 0,
  NORMAL_1X: 1,
  FAST_5X: 5,
  ULTRA_15X: 15,
};

export const VEHICLE_STATE_LABEL: Record<VehicleStateName, string> = {
  IN_TRANSIT: "W trasie",
  DELAYED: "Opóźniony",
  CHARGING: "Ładowanie",
  BROKEN_DOWN: "Awaria",
  IN_DEPOT_RESERVE: "Rezerwa w zajezdni",
};

export const VEHICLE_STATE_TONE: Record<VehicleStateName, Tone> = {
  IN_TRANSIT: "success",
  DELAYED: "warning",
  CHARGING: "accent",
  BROKEN_DOWN: "danger",
  IN_DEPOT_RESERVE: "default",
};

export const CATEGORY_LABEL: Record<VehicleCategory, string> = {
  TRAM: "Tramwaj",
  ELECTRIC_BUS: "Autobus elektryczny",
  DIESEL_BUS: "Autobus diesel",
};

export const DRIVER_STATE_LABEL: Record<DriverState, string> = {
  RESTING: "Wolne",
  ON_DUTY_DRIVING: "Na trasie",
  ON_MANDATORY_BREAK: "Przerwa",
  OVERTIME: "Nadgodziny",
  REFUSED_TO_WORK: "Odmowa jazdy",
};

export const DRIVER_STATE_TONE: Record<DriverState, Tone> = {
  RESTING: "default",
  ON_DUTY_DRIVING: "success",
  ON_MANDATORY_BREAK: "accent",
  OVERTIME: "warning",
  REFUSED_TO_WORK: "danger",
};

export const LICENSE_LABEL: Record<LicenseType, string> = {
  TRAM: "Tramwaj",
  BUS: "Autobus",
  ARTICULATED_BUS: "Przegubowiec",
};

export const SEVERITY_LABEL: Record<IncidentSeverity, string> = {
  LOW: "Niski",
  MEDIUM: "Średni",
  HIGH: "Wysoki",
  CRITICAL: "Krytyczny",
};

export const SEVERITY_TONE: Record<IncidentSeverity, Tone> = {
  LOW: "default",
  MEDIUM: "warning",
  HIGH: "danger",
  CRITICAL: "danger",
};

export const STRATEGY_LABEL: Record<ResolutionStrategyName, string> = {
  DYNAMIC_REROUTE: "Dynamiczny objazd",
  TEMPORARY_BUS_LINE: "Linia „Za Tramwaj”",
  ANTI_BUNCHING: "Wyrównanie taktu",
  DRIVER_RELIEF: "Podmiana kierowcy",
};

export const COMMAND_LABEL: Record<DispatchCommandType, string> = {
  REROUTE_LINE: "Objazd",
  CREATE_TEMP_LINE: "Linia zastępcza",
  SWAP_FATIGUED_DRIVER: "Podmiana",
  HOLD_VEHICLE_FOR_TACT: "Postój",
};

export const ROUTE_TYPE_LABEL: Record<RouteType, string> = {
  PERMANENT_TRAM: "Tramwajowa",
  PERMANENT_BUS: "Autobusowa",
  TEMPORARY_REPLACEMENT: "Zastępcza",
};

export const EFFECT_LABEL: Record<IncidentEffectType, string> = {
  TRACK_BLOCKAGE: "Blokada torowiska",
  POWER_GRID_FAILURE: "Brak zasilania",
  CONGESTION_SPIKE: "Korek",
  PASSENGER_SURGE: "Tłum pasażerów",
  VEHICLE_BREAKDOWN: "Awaria pojazdu",
};

export const SCENARIO_SHORTCUT: Record<ScenarioType, string> = {
  DLUGA_TRAM_BLOCKAGE: "Długa",
  BASZTOWA_RAIL_BUCKLING: "Basztowa",
  MOGILSKIE_POWER_FAILURE: "Mogilskie",
  TAURON_ARENA_CONCERT: "Tauron",
  ALEJE_BUS_BUNCHING: "Aleje",
};

export function satisfactionTone(value: number): Tone {
  if (value >= 70) return "success";
  if (value >= 50) return "warning";
  return "danger";
}

export function levelTone(value: number, warnAt: number, dangerAt: number): Tone {
  if (value >= dangerAt) return "danger";
  if (value >= warnAt) return "warning";
  return "success";
}
