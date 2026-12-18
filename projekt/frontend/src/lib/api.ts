import useSWR, { mutate, type SWRConfiguration } from "swr";
import type {
  AnalyticsBarsReportDTO,
  ApiErrorDTO,
  BudgetTransactionDTO,
  BuildStopRequest,
  CitizenCommentDTO,
  CreateRouteRequest,
  DepotDTO,
  DispatchRecommendationDTO,
  DriverCardDTO,
  IncidentDTO,
  NetworkTopologyDTO,
  PurchaseVehicleRequest,
  RoutePreviewDTO,
  RouteSummaryDTO,
  SaveSlotDTO,
  ScenarioDTO,
  ScenarioType,
  SimulationSpeed,
  StopNodeDTO,
  TelemetrySnapshotDTO,
  VehicleModelDTO,
  VehicleTelemetryDTO,
} from "@/types/diskrak";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Brak połączenia z serwerem DisKrak. Sprawdź, czy backend działa.");
  }
  const text = await response.text();
  const data = text ? (JSON.parse(text) as unknown) : null;
  if (!response.ok) {
    const error = data as Partial<ApiErrorDTO> | null;
    const message =
      error?.message && error.message.length > 0
        ? error.message
        : response.status === 404
          ? "Ta funkcja nie jest jeszcze dostępna w backendzie."
          : `Serwer zwrócił błąd ${response.status}.`;
    throw new ApiError(response.status, message);
  }
  return data as T;
}

export const fetcher = <T,>(path: string) => request<T>("GET", path);

export const keys = {
  topology: "/api/network/topology",
  routes: "/api/network/routes",
  state: "/api/simulation/state",
  models: "/api/fleet/models",
  depots: "/api/fleet/depots",
  transactions: "/api/budget/transactions",
  drivers: "/api/staff/drivers",
  scenarios: "/api/incidents/scenarios",
  recommendations: "/api/assistant/recommendations",
  spotted: "/api/gamification/spotted?limit=50",
  saves: "/api/saves",
  analytics: "/api/analytics/bars",
} as const;

const quiet: SWRConfiguration = { revalidateOnFocus: false, shouldRetryOnError: true, errorRetryInterval: 4000 };

export const useTopology = () =>
  useSWR<NetworkTopologyDTO>(keys.topology, fetcher, { ...quiet, revalidateIfStale: false });
export const useRoutes = () => useSWR<RouteSummaryDTO[]>(keys.routes, fetcher, quiet);
export const useRecommendations = () =>
  useSWR<DispatchRecommendationDTO[]>(keys.recommendations, fetcher, { ...quiet, refreshInterval: 15000 });
export const useDrivers = (live: boolean) =>
  useSWR<DriverCardDTO[]>(keys.drivers, fetcher, { ...quiet, refreshInterval: live ? 2000 : 15000 });
export const useModels = () => useSWR<VehicleModelDTO[]>(keys.models, fetcher, quiet);
export const useDepots = (active: boolean) =>
  useSWR<DepotDTO[]>(active ? keys.depots : null, fetcher, quiet);
export const useTransactions = (active: boolean) =>
  useSWR<BudgetTransactionDTO[]>(active ? keys.transactions : null, fetcher, { ...quiet, refreshInterval: 4000 });
export const useScenarios = () => useSWR<ScenarioDTO[]>(keys.scenarios, fetcher, quiet);
export const useSpotted = () => useSWR<CitizenCommentDTO[]>(keys.spotted, fetcher, quiet);
export const useSaves = (active: boolean) => useSWR<SaveSlotDTO[]>(active ? keys.saves : null, fetcher, quiet);
export const useAnalytics = (active: boolean) =>
  useSWR<AnalyticsBarsReportDTO>(active ? keys.analytics : null, fetcher, { ...quiet, refreshInterval: 5000 });
export const useRoutePreview = (routeId: string | null, refresh: number) =>
  useSWR<RoutePreviewDTO>(routeId ? `/api/network/routes/${routeId}/preview` : null, fetcher, {
    ...quiet,
    refreshInterval: refresh,
  });

export const api = {
  setSpeed: (speed: SimulationSpeed) => request<{ speed: SimulationSpeed }>("POST", "/api/simulation/speed", { speed }),
  state: () => request<TelemetrySnapshotDTO>("GET", keys.state),
  buildStop: (body: BuildStopRequest) => request<StopNodeDTO>("POST", "/api/network/stops", body),
  createRoute: (body: CreateRouteRequest) => request<RoutePreviewDTO>("POST", "/api/network/routes", body),
  purchase: (body: PurchaseVehicleRequest) => request<VehicleTelemetryDTO>("POST", "/api/fleet/purchase", body),
  recruit: () => request<DriverCardDTO>("POST", "/api/staff/recruit"),
  sendOnBreak: (id: string) => request<DriverCardDTO>("POST", `/api/staff/drivers/${id}/break`),
  swapOnRoute: (id: string) => request<DriverCardDTO>("POST", `/api/staff/drivers/${id}/swap`),
  dismiss: (id: string) => request<{ id: string }>("DELETE", `/api/staff/drivers/${id}`),
  triggerScenario: (type: ScenarioType) => request<IncidentDTO>("POST", `/api/incidents/scenarios/${type}`),
  resolveIncident: (id: string) => request<IncidentDTO>("POST", `/api/incidents/${id}/resolve`),
  approve: (id: string) => request<DispatchRecommendationDTO>("POST", `/api/assistant/recommendations/${id}/approve`),
  reject: (id: string) => request<DispatchRecommendationDTO>("POST", `/api/assistant/recommendations/${id}/reject`),
  undo: (id: string) => request<DispatchRecommendationDTO>("POST", `/api/assistant/recommendations/${id}/undo`),
  save: (saveName: string) => request<SaveSlotDTO>("POST", keys.saves, { saveName }),
  load: (id: number) => request<SaveSlotDTO>("POST", `/api/saves/${id}/load`),
  deleteSave: (id: number) => request<{ id: number }>("DELETE", `/api/saves/${id}`),
};

export function upsertRecommendation(recommendation: DispatchRecommendationDTO) {
  void mutate<DispatchRecommendationDTO[]>(
    keys.recommendations,
    (current) => {
      const list = current ?? [];
      const index = list.findIndex((r) => r.id === recommendation.id);
      if (index < 0) return [recommendation, ...list];
      const next = [...list];
      next[index] = recommendation;
      return next;
    },
    { revalidate: false },
  );
}

export function prependComment(comment: CitizenCommentDTO) {
  void mutate<CitizenCommentDTO[]>(
    keys.spotted,
    (current) => [comment, ...(current ?? []).filter((c) => c.id !== comment.id)].slice(0, 60),
    { revalidate: false },
  );
}

export function revalidate(...targets: string[]) {
  for (const key of targets) void mutate(key);
}

export function revalidatePreview() {
  void mutate((key) => typeof key === "string" && key.startsWith("/api/network/routes/") && key.endsWith("/preview"));
}
