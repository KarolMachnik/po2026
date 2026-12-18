export type SegmentType = "TRAM_TRACK" | "BUS_LANE" | "MIXED_ROAD";
export type RouteType = "PERMANENT_TRAM" | "PERMANENT_BUS" | "TEMPORARY_REPLACEMENT";
export type SimulationSpeed = "PAUSED" | "NORMAL_1X" | "FAST_5X" | "ULTRA_15X";
export type VehicleCategory = "TRAM" | "ELECTRIC_BUS" | "DIESEL_BUS";
export type VehicleStateName = "IN_TRANSIT" | "DELAYED" | "CHARGING" | "BROKEN_DOWN" | "IN_DEPOT_RESERVE";
export type LicenseType = "TRAM" | "BUS" | "ARTICULATED_BUS";
export type DriverState = "RESTING" | "ON_DUTY_DRIVING" | "ON_MANDATORY_BREAK" | "OVERTIME" | "REFUSED_TO_WORK";
export type DriverTraitCode = "ECO_DRIVER" | "SPEEDSTER" | "CALM_VETERAN" | "STRICT_UNIONIST";
export type IncidentSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type ScenarioType =
  | "DLUGA_TRAM_BLOCKAGE"
  | "BASZTOWA_RAIL_BUCKLING"
  | "MOGILSKIE_POWER_FAILURE"
  | "TAURON_ARENA_CONCERT"
  | "ALEJE_BUS_BUNCHING";
export type IncidentEffectType =
  | "TRACK_BLOCKAGE"
  | "POWER_GRID_FAILURE"
  | "CONGESTION_SPIKE"
  | "PASSENGER_SURGE"
  | "VEHICLE_BREAKDOWN";
export type DispatcherRank =
  | "TRAINEE"
  | "JUNIOR_DISPATCHER"
  | "SHIFT_COMMANDER"
  | "CHIEF_TRAFFIC_ENGINEER"
  | "MPK_PRESIDENT";
export type DispatchEventType =
  | "DELAY_OCCURRED"
  | "ECO_VEHICLE_DEPLOYED"
  | "DIESEL_IN_CENTER"
  | "TEMP_LINE_LAUNCHED"
  | "STOP_BUILT"
  | "OVERCROWDING";
export type RecommendationStatus = "PENDING" | "APPROVED" | "REJECTED" | "ROLLED_BACK";
export type DispatchCommandType =
  | "REROUTE_LINE"
  | "CREATE_TEMP_LINE"
  | "SWAP_FATIGUED_DRIVER"
  | "HOLD_VEHICLE_FOR_TACT";
export type ResolutionStrategyName =
  | "DYNAMIC_REROUTE"
  | "TEMPORARY_BUS_LINE"
  | "ANTI_BUNCHING"
  | "DRIVER_RELIEF";
export type Sentiment = "POSITIVE" | "NEUTRAL" | "ANGRY";

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface DistrictPreferenceWeightsDTO {
  punctualityWeight: number;
  ecoFleetWeight: number;
  overcrowdingWeight: number;
  replacementSpeedWeight: number;
}

export interface DistrictDTO {
  id: string;
  name: string;
  populationWeight: number;
  satisfactionScore: number;
  weights: DistrictPreferenceWeightsDTO;
}

export interface StopNodeDTO {
  id: string;
  name: string;
  districtId: string;
  coordinates: Coordinates;
  waitingPassengers: number;
  terminalLoop: boolean;
  pantographCharger: boolean;
  depot: boolean;
  depotCapacity: number;
  customBuilt: boolean;
  constructionCost: number;
}

export interface TrackSegmentDTO {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  type: SegmentType;
  lengthKm: number;
  baseSpeedLimitKmh: number;
  congestionFactor: number;
  blocked: boolean;
  hasPowerSupply: boolean;
}

export interface NetworkTopologyDTO {
  districts: DistrictDTO[];
  stops: StopNodeDTO[];
  segments: TrackSegmentDTO[];
}

export interface RouteSummaryDTO {
  id: string;
  lineNumber: string;
  routeType: RouteType;
  frequencyMinutes: number;
  temporary: boolean;
  headsign: string | null;
  firstStopName: string;
  lastStopName: string;
  stopCount: number;
}

export interface RoutePreviewDTO {
  routeId: string;
  lineNumber: string;
  routeType: RouteType;
  totalDistanceKm: number;
  estimatedTravelMinutes: number;
  polyline: Coordinates[];
  stopNames: string[];
  bottleneckStopNames: string[];
  stopLegMinutes?: number[];
}

export interface BuildStopRequest {
  name: string;
  segmentId: string;
  coordinates: Coordinates;
  terminalLoop: boolean;
  pantographCharger: boolean;
}

export interface CreateRouteRequest {
  lineNumber: string;
  routeType: RouteType;
  stopIds: string[];
  frequencyMinutes: number;
}

export interface VehicleTelemetryDTO {
  id: string;
  sideNumber: string;
  modelCode: string;
  modelName: string;
  category: VehicleCategory;
  position: Coordinates;
  headingDeg: number;
  state: VehicleStateName;
  stateColorHex: string;
  routeId: string | null;
  lineNumber: string | null;
  driverId: string | null;
  passengers: number;
  capacity: number;
  energyPercent: number;
  delayMinutes: number;
}

export interface BudgetDTO {
  balancePln: number;
  hourlyBalancePln: number;
}

export interface RatingDTO {
  overallScore: number;
  citySatisfaction: number;
  rank: DispatcherRank;
  experiencePoints: number;
  hourlySubsidyPln: number;
}

export interface IncidentEffectDTO {
  type: IncidentEffectType;
  description: string;
}

export interface IncidentDTO {
  id: string;
  title: string;
  description: string;
  scenarioType: ScenarioType | null;
  severity: IncidentSeverity;
  epicenter: Coordinates;
  remainingTicks: number;
  totalTicks: number;
  active: boolean;
  effects: IncidentEffectDTO[];
  affectedSegmentIds: string[];
  affectedStopIds: string[];
}

export interface SegmentStatusDTO {
  id: string;
  blocked: boolean;
  hasPowerSupply: boolean;
  congestionFactor: number;
}

export interface SimulationTotalsDTO {
  passengersOnBoard: number;
  waitingPassengers: number;
  vehiclesInService: number;
  vehiclesTotal: number;
  driversOnDuty: number;
  driversTotal: number;
}

export interface TelemetrySnapshotDTO {
  tick: number;
  simulatedClock: string;
  speed: SimulationSpeed;
  budget: BudgetDTO;
  rating: RatingDTO;
  vehicles: VehicleTelemetryDTO[];
  districts: DistrictDTO[];
  activeIncidents: IncidentDTO[];
  segmentStatuses: SegmentStatusDTO[];
  totals: SimulationTotalsDTO;
}

export interface VehicleModelDTO {
  code: string;
  modelName: string;
  category: VehicleCategory;
  maxCapacity: number;
  purchasePrice: number;
  costPerKm: number;
  ecoScore: number;
  hasAutonomousBattery: boolean;
  batteryCapacityKwh: number;
  fuelTankCapacityLiters: number;
}

export interface DepotDTO {
  id: string;
  name: string;
  coordinates: Coordinates;
  maxFleetCapacity: number;
  parkedVehicles: number;
}

export interface PurchaseVehicleRequest {
  modelCode: string;
  depotId: string;
}

export interface BudgetTransactionDTO {
  id: string;
  amountPln: number;
  title: string;
  simulatedClock: string;
  timestamp: string;
}

export interface DriverCardDTO {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  age: number;
  avatarSeed: string;
  hourlyWagePln: number;
  licenses: LicenseType[];
  traitCode: DriverTraitCode;
  traitName: string;
  traitDescription: string;
  continuousDrivingMinutes: number;
  totalShiftMinutesToday: number;
  mandatoryBreakRemainingMinutes: number;
  maxContinuousMinutes: number;
  standardShiftMinutes: number;
  maxOvertimeMinutes: number;
  fatigueLevel: number;
  stressLevel: number;
  currentState: DriverState;
  assignedVehicleId: string | null;
  assignedVehicleSideNumber: string | null;
  assignedLineNumber: string | null;
  approachingLimit: boolean;
  requiresImmediateBreak: boolean;
  inOvertime: boolean;
}

export interface ScenarioDTO {
  type: ScenarioType;
  title: string;
  subtitle: string;
  description: string;
  severity: IncidentSeverity;
  durationTicks: number;
  epicenter: Coordinates;
  effectsSummary: string[];
}

export interface DispatchCommandDTO {
  type: DispatchCommandType;
  description: string;
  estimatedCostPln: number;
}

export interface DispatchRecommendationDTO {
  id: string;
  title: string;
  aiJustification: string;
  confidenceScore: number;
  predictedDistrictImpact: string;
  totalCost: number;
  status: RecommendationStatus;
  strategy: ResolutionStrategyName;
  severity: IncidentSeverity;
  incidentId: string | null;
  createdAtClock: string;
  resolvedAtClock: string | null;
  commands: DispatchCommandDTO[];
  focus: Coordinates | null;
  previewPolyline: Coordinates[];
}

export interface CitizenCommentDTO {
  id: string;
  authorHandle: string;
  districtName: string;
  message: string;
  pointsDelta: number;
  sentiment: Sentiment;
  timestamp: string;
}

export interface SaveSlotDTO {
  id: number;
  saveName: string;
  createdAt: string;
  inGameClock: string;
  inGameTicks: number;
  budgetPln: number;
  dispatcherScore: number;
  dispatcherRank: DispatcherRank;
}

export interface CreateSaveRequest {
  saveName: string;
}

export interface FinancialBarItemDTO {
  hourLabel: string;
  ticketRevenue: number;
  citySubsidy: number;
  energyAndFuelCost: number;
  driverWagesAndOvertime: number;
}

export interface DistrictBarItemDTO {
  districtName: string;
  satisfactionPercent: number;
  avgWaitMinutes: number;
  ecoWeight: number;
}

export interface LinePerformanceBarItemDTO {
  lineNumber: string;
  passengersCarried: number;
  passengersLeftBehind: number;
  punctualityPercent: number;
}

export interface DriverWorkforceBarItemDTO {
  categoryLabel: string;
  driverCount: number;
}

export interface AnalyticsBarsReportDTO {
  financialBars: FinancialBarItemDTO[];
  districtBars: DistrictBarItemDTO[];
  linePerformanceBars: LinePerformanceBarItemDTO[];
  driverWorkforceBars: DriverWorkforceBarItemDTO[];
}

export type DispatchFeedEventKind =
  | "INCIDENT_STARTED"
  | "INCIDENT_RESOLVED"
  | "RECOMMENDATION_CREATED"
  | "RECOMMENDATION_APPROVED"
  | "RECOMMENDATION_REJECTED"
  | "RECOMMENDATION_ROLLED_BACK"
  | "VEHICLE_PURCHASED"
  | "STOP_BUILT"
  | "ROUTE_CREATED"
  | "DRIVER_RECRUITED"
  | "DRIVER_DISMISSED"
  | "DRIVER_ON_BREAK"
  | "GAME_SAVED"
  | "GAME_LOADED"
  | "RANK_CHANGED"
  | "BUDGET_ALERT";

export interface DispatchFeedEventDTO {
  id: string;
  kind: DispatchFeedEventKind;
  message: string;
  tone: "info" | "success" | "warning" | "danger";
  simulatedClock: string;
}

export interface ApiErrorDTO {
  status: number;
  error?: string;
  message: string;
}

export type LeftPanelTab = "assistant" | "network" | "drivers" | "city";
export type ModalKey = "shop" | "analytics" | "saves";

export type SandboxUiCommand =
  | { action: "tab"; tab: LeftPanelTab }
  | { action: "open"; modal: ModalKey }
  | { action: "close" }
  | { action: "previewRoute"; routeId: string }
  | { action: "openDriver"; driverId: string }
  | { action: "flyTo"; coordinates: Coordinates; zoom?: number }
  | { action: "highlightRecommendation"; recommendationId: string | null }
  | { action: "toast"; message: string; tone?: "info" | "success" | "warning" | "danger" };
