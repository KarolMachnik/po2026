import { randomUUID } from "node:crypto";
import type {
  AnalyticsBarsReportDTO,
  BudgetTransactionDTO,
  BuildStopRequest,
  CitizenCommentDTO,
  Coordinates,
  CreateRouteRequest,
  DepotDTO,
  DispatchCommandType,
  DispatchEventType,
  DispatchFeedEventDTO,
  DispatchFeedEventKind,
  DispatchRecommendationDTO,
  DispatcherRank,
  DistrictDTO,
  DriverCardDTO,
  DriverState,
  FinancialBarItemDTO,
  IncidentDTO,
  IncidentEffectType,
  IncidentSeverity,
  LicenseType,
  NetworkTopologyDTO,
  PurchaseVehicleRequest,
  RecommendationStatus,
  ResolutionStrategyName,
  RoutePreviewDTO,
  RouteSummaryDTO,
  RouteType,
  SandboxUiCommand,
  SaveSlotDTO,
  ScenarioDTO,
  ScenarioType,
  Sentiment,
  SimulationSpeed,
  StopNodeDTO,
  TelemetrySnapshotDTO,
  VehicleCategory,
  VehicleModelDTO,
  VehicleStateName,
  VehicleTelemetryDTO,
} from "../src/types/diskrak";
import {
  CityGraph,
  bearingDeg,
  busTraversable,
  haversineKm,
  tramTraversable,
  travelMinutes,
  type GraphSegment,
  type SegmentPredicate,
} from "./graph";
import { loadSeed, type Seed, type SeedDistrict, type SeedStop, type SeedVehicleModel } from "./seed";
import {
  FIRST_NAMES,
  LAST_NAMES,
  RANK_LABELS,
  SCENARIOS,
  TRAITS,
  ambientComment,
  eventComment,
  pickHandle,
  shortDistrictName,
  type TraitDefinition,
} from "./text";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export type Publish = (destination: string, payload: unknown) => void;

const SPEED_MULTIPLIER: Record<SimulationSpeed, number> = {
  PAUSED: 0,
  NORMAL_1X: 1,
  FAST_5X: 5,
  ULTRA_15X: 15,
};
const TICK_MS = 500;
const TICK_SIM_SECONDS = 10;
const START_BUDGET = 2_500_000;
const TICKET_PRICE = 4;
const STOP_COST = 180_000;
const STOP_WITH_CHARGER_COST = 350_000;
const MAX_CONTINUOUS = 270;
const STANDARD_SHIFT = 480;
const MAX_OVERTIME = 120;
const RECRUITMENT_COST = 2_500;
const STATE_COLORS: Record<VehicleStateName, string> = {
  IN_TRANSIT: "#22c55e",
  DELAYED: "#f59e0b",
  CHARGING: "#38bdf8",
  BROKEN_DOWN: "#ef4444",
  IN_DEPOT_RESERVE: "#64748b",
};

interface SimStop extends SeedStop {
  waiting: number;
}

interface SimSegment extends GraphSegment {
  baseCongestion: number;
}

interface SimRoute {
  id: string;
  lineNumber: string;
  routeType: RouteType;
  frequencyMinutes: number;
  temporary: boolean;
  headsign: string | null;
  stopIds: string[];
  legMinutes: number[];
  path: string[];
  custom: boolean;
  pairRouteId: string | null;
}

interface SimVehicle {
  id: string;
  sideNumber: string;
  modelCode: string;
  category: VehicleCategory;
  capacity: number;
  passengers: number;
  energy: number;
  autonomousKm: number;
  state: VehicleStateName;
  routeId: string | null;
  driverId: string | null;
  depotId: string;
  pathIndex: number;
  progress: number;
  reverse: boolean;
  lat: number;
  lng: number;
  heading: number;
  delayMinutes: number;
  holdSeconds: number;
  chargingSeconds: number;
  broken: boolean;
}

interface SimDriver {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  age: number;
  avatarSeed: string;
  hourlyWagePln: number;
  licenses: LicenseType[];
  traitCode: TraitDefinition["code"];
  continuous: number;
  shift: number;
  breakRemaining: number;
  fatigue: number;
  stress: number;
  state: DriverState;
  vehicleId: string | null;
}

interface SimEffect {
  type: IncidentEffectType;
  description: string;
  segmentIds: string[];
  stopIds: string[];
  amount: number;
  vehicleId: string | null;
  saved: Record<string, number | boolean>;
}

interface SimIncident {
  id: string;
  title: string;
  description: string;
  scenarioType: ScenarioType | null;
  severity: IncidentSeverity;
  epicenter: Coordinates;
  remainingTicks: number;
  totalTicks: number;
  active: boolean;
  effects: SimEffect[];
}

interface SimCommand {
  type: DispatchCommandType;
  description: string;
  estimatedCostPln: number;
  payload: Record<string, unknown>;
  undo: Record<string, unknown> | null;
}

interface SimRecommendation {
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
  commands: SimCommand[];
  focus: Coordinates | null;
  previewPolyline: Coordinates[];
  impacts: { districtId: string; type: DispatchEventType; baseDelta: number }[];
  subjectKey: string;
}

interface LinePerformance {
  carried: number;
  leftBehind: number;
  arrivals: number;
  onTime: number;
}

interface HourAccumulator {
  hourLabel: string;
  ticketRevenue: number;
  citySubsidy: number;
  energyAndFuelCost: number;
  driverWagesAndOvertime: number;
}

interface WorldState {
  tick: number;
  clockSeconds: number;
  speed: SimulationSpeed;
  budget: number;
  transactions: BudgetTransactionDTO[];
  pendingTickets: number;
  pendingEnergy: number;
  pendingWages: number;
  netByMinute: { minute: number; net: number }[];
  hour: HourAccumulator;
  hourlyHistory: FinancialBarItemDTO[];
  score: number;
  xp: number;
  rank: DispatcherRank;
  satisfaction: Record<string, number>;
  stops: Record<string, SimStop>;
  segments: Record<string, SimSegment>;
  routes: Record<string, SimRoute>;
  vehicles: Record<string, SimVehicle>;
  drivers: Record<string, SimDriver>;
  incidents: Record<string, SimIncident>;
  recommendations: SimRecommendation[];
  history: string[];
  spotted: CitizenCommentDTO[];
  linePerformance: Record<string, LinePerformance>;
  counters: { side: number; employee: number; tempLine: number };
}

interface SaveSlot {
  dto: SaveSlotDTO;
  memento: WorldState;
}

interface ScheduledTask {
  atTick: number;
  run: () => void;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function round(value: number, digits = 2) {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

function formatClock(seconds: number, withSeconds = false) {
  const daySeconds = ((Math.floor(seconds) % 86400) + 86400) % 86400;
  const h = Math.floor(daySeconds / 3600);
  const m = Math.floor((daySeconds % 3600) / 60);
  const s = daySeconds % 60;
  const base = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  return withSeconds ? `${base}:${String(s).padStart(2, "0")}` : base;
}

function formatPln(value: number) {
  return `${Math.round(value).toLocaleString("pl-PL")} zł`;
}

function rankFor(score: number): DispatcherRank {
  if (score > 85) return "MPK_PRESIDENT";
  if (score > 75) return "CHIEF_TRAFFIC_ENGINEER";
  if (score > 60) return "SHIFT_COMMANDER";
  if (score > 40) return "JUNIOR_DISPATCHER";
  return "TRAINEE";
}

const RANK_ORDER: DispatcherRank[] = [
  "TRAINEE",
  "JUNIOR_DISPATCHER",
  "SHIFT_COMMANDER",
  "CHIEF_TRAFFIC_ENGINEER",
  "MPK_PRESIDENT",
];

const INITIAL_LINES: { line: string; count: number; models: string[] }[] = [
  { line: "50", count: 3, models: ["LAJKONIK", "KRAKOWIAK", "LAJKONIK"] },
  { line: "18", count: 2, models: ["KRAKOWIAK", "LAJKONIK"] },
  { line: "4", count: 2, models: ["KRAKOWIAK"] },
  { line: "52", count: 2, models: ["LAJKONIK", "KRAKOWIAK"] },
  { line: "8", count: 2, models: ["KRAKOWIAK"] },
  { line: "13", count: 2, models: ["KRAKOWIAK"] },
  { line: "22", count: 2, models: ["KRAKOWIAK"] },
  { line: "1", count: 1, models: ["KRAKOWIAK"] },
  { line: "5", count: 1, models: ["KRAKOWIAK"] },
  { line: "3", count: 1, models: ["KRAKOWIAK"] },
  { line: "179", count: 2, models: ["SOLARIS_E18", "JELCZ_DIESEL"] },
  { line: "152", count: 2, models: ["SOLARIS_E18"] },
  { line: "164", count: 2, models: ["SOLARIS_E18", "JELCZ_DIESEL"] },
  { line: "139", count: 1, models: ["SOLARIS_E18"] },
  { line: "144", count: 1, models: ["JELCZ_DIESEL"] },
  { line: "173", count: 1, models: ["SOLARIS_E18"] },
  { line: "501", count: 1, models: ["SOLARIS_E18"] },
  { line: "502", count: 1, models: ["SOLARIS_E18"] },
  { line: "503", count: 1, models: ["JELCZ_DIESEL"] },
];

const DEPOT_RESERVES = ["SOLARIS_E18", "SOLARIS_E18", "SOLARIS_E18", "JELCZ_DIESEL", "JELCZ_DIESEL", "LAJKONIK"];
const RESERVE_DRIVERS = 8;

export class World {
  private readonly seed: Seed;
  private readonly models = new Map<string, SeedVehicleModel>();
  private readonly districts = new Map<string, SeedDistrict>();
  private s!: WorldState;
  private graph!: CityGraph;
  private random = mulberry32(42);
  private timer: NodeJS.Timeout | null = null;
  private tasks: ScheduledTask[] = [];
  private saves: SaveSlot[] = [];
  private saveCounter = 0;
  private routeStopSets = new Map<string, Set<string>>();
  private servedStops: string[] = [];
  private lastPassiveCommentAt = 0;
  private lastAmbientCommentAt = 0;
  private eventCounter = 0;

  constructor(private readonly publish: Publish) {
    this.seed = loadSeed();
    for (const model of this.seed.models) this.models.set(model.code, model);
    for (const district of this.seed.districts) this.districts.set(district.id, district);
    this.reset();
  }

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => {
      try {
        this.tickOnce();
      } catch (error) {
        console.error("[symulacja] błąd ticka", error);
      }
    }, TICK_MS);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  reset(seedNumber = 42) {
    this.random = mulberry32(seedNumber);
    this.tasks = [];
    const stops: Record<string, SimStop> = {};
    for (const stop of this.seed.stops) {
      stops[stop.id] = { ...stop, waiting: Math.floor(this.random() * 25) };
    }
    const segments: Record<string, SimSegment> = {};
    for (const segment of this.seed.segments) {
      segments[segment.id] = {
        id: segment.id,
        fromNodeId: segment.fromNodeId,
        toNodeId: segment.toNodeId,
        type: segment.type,
        lengthKm: segment.lengthKm,
        baseSpeedKmh: segment.baseSpeedKmh,
        hasPowerSupply: segment.hasPowerSupply,
        congestionFactor: segment.congestionFactor,
        baseCongestion: segment.congestionFactor,
        blocked: segment.blocked,
      };
    }
    const satisfaction: Record<string, number> = {};
    for (const district of this.seed.districts) {
      satisfaction[district.id] = round(70 + this.random() * 14, 1);
    }
    this.s = {
      tick: 0,
      clockSeconds: 6 * 3600,
      speed: "NORMAL_1X",
      budget: START_BUDGET,
      transactions: [],
      pendingTickets: 0,
      pendingEnergy: 0,
      pendingWages: 0,
      netByMinute: [],
      hour: { hourLabel: "06:00", ticketRevenue: 0, citySubsidy: 0, energyAndFuelCost: 0, driverWagesAndOvertime: 0 },
      hourlyHistory: [],
      score: 74,
      xp: 1180,
      rank: "SHIFT_COMMANDER",
      satisfaction,
      stops,
      segments,
      routes: {},
      vehicles: {},
      drivers: {},
      incidents: {},
      recommendations: [],
      history: [],
      spotted: [],
      linePerformance: {},
      counters: { side: 900, employee: 1000, tempLine: 0 },
    };
    this.graph = new CityGraph(this.s.stops, this.s.segments);
    for (const route of this.seed.routes) {
      this.s.routes[route.id] = {
        id: route.id,
        lineNumber: route.lineNumber,
        routeType: route.routeType,
        frequencyMinutes: route.frequencyMinutes,
        temporary: route.temporary,
        headsign: route.headsign,
        stopIds: [...route.stopIds],
        legMinutes: [...route.legMinutes],
        path: this.directPath(route.stopIds, route.routeType),
        custom: false,
        pairRouteId: null,
      };
    }
    this.computeRoutePairs();
    this.rebuildRouteCaches();
    this.addTransaction(START_BUDGET, "Budżet startowy zmiany");
    this.seedFleetAndStaff();
    this.prefillNightAnalytics();
    this.seedInitialComments();
    this.refreshServedStops();
    this.recomputeRating(true);
  }

  private directPath(stopIds: string[], routeType: RouteType): string[] {
    const tramLike = routeType === "PERMANENT_TRAM";
    const path: string[] = [];
    for (let i = 0; i + 1 < stopIds.length; i++) {
      const candidates = this.graph.segmentsBetween(stopIds[i], stopIds[i + 1]);
      if (candidates.length === 0) continue;
      const preferred =
        candidates.find((c) => (tramLike ? c.type === "TRAM_TRACK" : c.type !== "TRAM_TRACK")) ?? candidates[0];
      path.push(preferred.id);
    }
    return path;
  }

  private computeRoutePairs() {
    const byLine = new Map<string, SimRoute[]>();
    for (const route of Object.values(this.s.routes)) {
      const list = byLine.get(route.lineNumber) ?? [];
      list.push(route);
      byLine.set(route.lineNumber, list);
    }
    for (const route of Object.values(this.s.routes)) {
      const last = this.s.stops[route.stopIds[route.stopIds.length - 1]];
      if (!last) continue;
      let best: SimRoute | null = null;
      let bestDistance = 0.8;
      for (const other of byLine.get(route.lineNumber) ?? []) {
        if (other.id === route.id || other.path.length === 0) continue;
        const first = this.s.stops[other.stopIds[0]];
        if (!first) continue;
        const distance = haversineKm(last.lat, last.lng, first.lat, first.lng);
        if (distance < bestDistance) {
          best = other;
          bestDistance = distance;
        }
      }
      route.pairRouteId = best?.id ?? null;
    }
  }

  private rebuildRouteCaches() {
    this.routeStopSets.clear();
    for (const route of Object.values(this.s.routes)) {
      this.routeStopSets.set(route.id, new Set(route.stopIds));
    }
  }

  private refreshServedStops() {
    const served = new Set<string>();
    for (const vehicle of Object.values(this.s.vehicles)) {
      if (!vehicle.routeId) continue;
      for (const stopId of this.routeStopSets.get(vehicle.routeId) ?? []) served.add(stopId);
    }
    this.servedStops = [...served];
  }

  private routesForLine(line: string, type?: RouteType) {
    return Object.values(this.s.routes)
      .filter((r) => r.lineNumber === line && r.path.length > 3 && (!type || r.routeType === type))
      .sort((a, b) => b.stopIds.length - a.stopIds.length);
  }

  private nextSideNumber(category: VehicleCategory) {
    this.s.counters.side += 1;
    const prefix = category === "TRAM" ? "RG" : category === "ELECTRIC_BUS" ? "BE" : "BD";
    return `${prefix}${this.s.counters.side}`;
  }

  private createVehicle(modelCode: string, depotId: string): SimVehicle {
    const model = this.models.get(modelCode);
    if (!model) throw new ApiError(404, `Nieznany model pojazdu: ${modelCode}`);
    const depot = this.s.stops[depotId];
    const vehicle: SimVehicle = {
      id: randomUUID(),
      sideNumber: this.nextSideNumber(model.category),
      modelCode,
      category: model.category,
      capacity: model.maxCapacity,
      passengers: 0,
      energy: 100,
      autonomousKm: model.hasAutonomousBattery ? 3 : 0,
      state: "IN_DEPOT_RESERVE",
      routeId: null,
      driverId: null,
      depotId,
      pathIndex: 0,
      progress: 0,
      reverse: false,
      lat: depot.lat,
      lng: depot.lng,
      heading: 0,
      delayMinutes: 0,
      holdSeconds: 0,
      chargingSeconds: 0,
      broken: false,
    };
    this.s.vehicles[vehicle.id] = vehicle;
    return vehicle;
  }

  private generateDriver(licenses?: LicenseType[]): SimDriver {
    const first = FIRST_NAMES[Math.floor(this.random() * FIRST_NAMES.length)];
    let last = LAST_NAMES[Math.floor(this.random() * LAST_NAMES.length)];
    const femaleFirst = first.endsWith("a");
    if (femaleFirst && last.endsWith("ski")) last = `${last.slice(0, -1)}a`;
    this.s.counters.employee += 1 + Math.floor(this.random() * 37);
    const trait = TRAITS[Math.floor(this.random() * TRAITS.length)];
    const pool: LicenseType[][] = [["TRAM"], ["BUS"], ["BUS", "ARTICULATED_BUS"], ["TRAM", "BUS"]];
    const driver: SimDriver = {
      id: randomUUID(),
      employeeCode: `MPK-${this.s.counters.employee}`,
      firstName: first,
      lastName: last,
      age: 22 + Math.floor(this.random() * 39),
      avatarSeed: `${first}-${last}-${this.s.counters.employee}`,
      hourlyWagePln: round(35 + this.random() * 23, 2),
      licenses: licenses ?? pool[Math.floor(this.random() * pool.length)],
      traitCode: trait.code,
      continuous: 0,
      shift: 0,
      breakRemaining: 0,
      fatigue: Math.floor(this.random() * 12),
      stress: Math.floor(this.random() * 15),
      state: "RESTING",
      vehicleId: null,
    };
    this.s.drivers[driver.id] = driver;
    return driver;
  }

  private placeOnRoute(vehicle: SimVehicle, route: SimRoute, fraction: number) {
    vehicle.routeId = route.id;
    vehicle.pathIndex = clamp(Math.floor(fraction * route.path.length), 0, Math.max(0, route.path.length - 1));
    vehicle.progress = this.random() * 0.8;
    vehicle.reverse = false;
    vehicle.state = "IN_TRANSIT";
    this.updateVehiclePosition(vehicle);
  }

  private seedFleetAndStaff() {
    const depots = this.depotStops();
    const tramDepot = depots.find((d) => d.name.includes("Podgórze")) ?? depots[0];
    const busDepot = depots.find((d) => d.name.includes("Wola Duchacka")) ?? depots[0];
    let tiredAssigned = false;
    let unionistAssigned = false;
    for (const config of INITIAL_LINES) {
      const isTram = this.models.get(config.models[0])?.category === "TRAM";
      const variants = this.routesForLine(config.line, isTram ? "PERMANENT_TRAM" : "PERMANENT_BUS");
      if (variants.length === 0) continue;
      for (let i = 0; i < config.count; i++) {
        const modelCode = config.models[i % config.models.length];
        const model = this.models.get(modelCode)!;
        const vehicle = this.createVehicle(modelCode, isTram ? tramDepot.id : busDepot.id);
        vehicle.passengers = Math.floor(model.maxCapacity * (0.2 + this.random() * 0.4));
        vehicle.energy = model.category === "TRAM" ? 100 : round(55 + this.random() * 40, 1);
        const route = variants[i % variants.length];
        this.placeOnRoute(vehicle, route, (i + 0.3) / (config.count + 0.5) + this.random() * 0.1);
        const licenses: LicenseType[] =
          model.category === "TRAM" ? ["TRAM"] : model.maxCapacity > 100 ? ["BUS", "ARTICULATED_BUS"] : ["BUS"];
        const driver = this.generateDriver(licenses);
        driver.vehicleId = vehicle.id;
        driver.state = "ON_DUTY_DRIVING";
        driver.continuous = Math.floor(20 + this.random() * 170);
        driver.shift = driver.continuous + Math.floor(this.random() * 160);
        driver.fatigue = clamp(Math.floor(driver.shift / 6 + this.random() * 10), 0, 100);
        if (!tiredAssigned && config.line === "50") {
          driver.continuous = 246;
          driver.shift = 330;
          driver.fatigue = 78;
          driver.traitCode = "CALM_VETERAN";
          tiredAssigned = true;
        }
        if (!unionistAssigned && config.line === "152") {
          driver.traitCode = "STRICT_UNIONIST";
          driver.continuous = 120;
          driver.shift = 452;
          driver.fatigue = 64;
          unionistAssigned = true;
        }
        vehicle.driverId = driver.id;
      }
    }
    DEPOT_RESERVES.forEach((code, index) => {
      const model = this.models.get(code)!;
      const depot = model.category === "TRAM" ? tramDepot : depots[index % depots.length];
      this.createVehicle(code, depot.id);
    });
    for (let i = 0; i < RESERVE_DRIVERS; i++) {
      const driver = this.generateDriver(i % 3 === 0 ? ["TRAM", "BUS"] : ["BUS", "ARTICULATED_BUS"]);
      driver.fatigue = Math.floor(this.random() * 8);
    }
  }

  private prefillNightAnalytics() {
    const nightHours = ["02:00", "03:00", "04:00", "05:00"];
    nightHours.forEach((label, index) => {
      const factor = 0.35 + index * 0.18;
      this.s.hourlyHistory.push({
        hourLabel: label,
        ticketRevenue: Math.round(9_000 * factor + this.random() * 1500),
        citySubsidy: Math.round(33_000 + this.random() * 2000),
        energyAndFuelCost: Math.round(7_500 * factor + 2500 + this.random() * 900),
        driverWagesAndOvertime: Math.round(5_200 + index * 900 + this.random() * 400),
      });
    });
  }

  private seedInitialComments() {
    const lines = [
      { handle: "@nowohucianin", district: "XVIII Nowa Huta", message: "Takt na 52 jest dziś super, jak w zegarku.", points: 3, sentiment: "POSITIVE" as Sentiment },
      { handle: "@Student_AGH", district: "V Krowodrza / AGH", message: "Dzięki za rezerwowy autobus na Czarnowiejskiej!", points: 5, sentiment: "POSITIVE" as Sentiment },
      { handle: "@mieszkaniec_18", district: "I Stare Miasto", message: "Osiemnastka znowu przyjechała w stadzie z czwórką. Co się dzieje?", points: -4, sentiment: "ANGRY" as Sentiment },
    ];
    for (const entry of lines) {
      this.s.spotted.unshift({
        id: randomUUID(),
        authorHandle: entry.handle,
        districtName: shortDistrictName(entry.district),
        message: entry.message,
        pointsDelta: entry.points,
        sentiment: entry.sentiment,
        timestamp: formatClock(this.s.clockSeconds - 300 + this.s.spotted.length * 60),
      });
    }
  }

  private depotStops() {
    return Object.values(this.s.stops).filter((s) => s.depot);
  }

  private trait(driver: SimDriver) {
    return TRAITS.find((t) => t.code === driver.traitCode) ?? TRAITS[0];
  }

  private canDrive(driver: SimDriver | undefined) {
    return !!driver && (driver.state === "ON_DUTY_DRIVING" || driver.state === "OVERTIME");
  }

  private get multiplier() {
    return SPEED_MULTIPLIER[this.s.speed];
  }

  tickOnce() {
    const multiplier = this.multiplier;
    if (multiplier > 0) {
      const dt = TICK_SIM_SECONDS * multiplier;
      const previousClock = this.s.clockSeconds;
      this.s.clockSeconds += dt;
      this.s.tick += 1;
      this.spawnPassengers(dt);
      this.moveVehicles(dt);
      this.updateDrivers(dt);
      this.updateIncidents();
      this.updateDistricts(dt);
      this.updateEconomy(previousClock, this.s.clockSeconds);
      this.recomputeRating(false, dt);
      this.runStrategies();
      this.maybeAmbientComment();
      this.runScheduled();
    }
    this.publish("/topic/telemetry", this.telemetry());
  }

  private runScheduled() {
    const due = this.tasks.filter((t) => t.atTick <= this.s.tick);
    this.tasks = this.tasks.filter((t) => t.atTick > this.s.tick);
    for (const task of due) task.run();
  }

  private schedule(ticksFromNow: number, run: () => void) {
    this.tasks.push({ atTick: this.s.tick + ticksFromNow, run });
  }

  private isRushHour() {
    const hour = (this.s.clockSeconds / 3600) % 24;
    return (hour >= 7 && hour < 9) || (hour >= 15 && hour < 18);
  }

  private spawnPassengers(dt: number) {
    const dtMin = dt / 60;
    const rush = this.isRushHour() ? 1.9 : 1;
    for (const stopId of this.servedStops) {
      const stop = this.s.stops[stopId];
      if (!stop || stop.depot) continue;
      const district = this.districts.get(stop.districtId);
      if (stop.waiting > 260) continue;
      const rate = 0.55 * rush * (district?.populationWeight ?? 1) * (0.6 + this.random() * 0.8);
      stop.waiting += rate * dtMin;
    }
  }

  private currentSegment(vehicle: SimVehicle): SimSegment | null {
    const route = vehicle.routeId ? this.s.routes[vehicle.routeId] : null;
    if (!route || route.path.length === 0) return null;
    const id = route.path[clamp(vehicle.pathIndex, 0, route.path.length - 1)];
    return this.s.segments[id] ?? null;
  }

  private updateVehiclePosition(vehicle: SimVehicle) {
    const segment = this.currentSegment(vehicle);
    if (!segment) return;
    const a = this.s.stops[vehicle.reverse ? segment.toNodeId : segment.fromNodeId];
    const b = this.s.stops[vehicle.reverse ? segment.fromNodeId : segment.toNodeId];
    if (!a || !b) return;
    vehicle.lat = a.lat + (b.lat - a.lat) * vehicle.progress;
    vehicle.lng = a.lng + (b.lng - a.lng) * vehicle.progress;
    if (a.lat !== b.lat || a.lng !== b.lng) vehicle.heading = round(bearingDeg(a.lat, a.lng, b.lat, b.lng), 1);
  }

  private effectiveSpeed(vehicle: SimVehicle, segment: SimSegment, driver: SimDriver): number {
    if (segment.blocked) return 0;
    if (vehicle.category === "TRAM" && !segment.hasPowerSupply && segment.type === "TRAM_TRACK") {
      if (vehicle.autonomousKm <= 0.05) return 0;
    }
    if (vehicle.category === "ELECTRIC_BUS" && vehicle.energy <= 5) return 0;
    if (vehicle.category === "DIESEL_BUS" && vehicle.energy <= 1) return 0;
    const rush = this.isRushHour() && segment.type !== "TRAM_TRACK" ? 0.82 : 1;
    const base = (segment.baseSpeedKmh / Math.max(1, segment.congestionFactor)) * rush;
    return Math.max(4, base * this.trait(driver).speedMultiplier);
  }

  private consumeEnergy(vehicle: SimVehicle, km: number, segment: SimSegment, driver: SimDriver) {
    const model = this.models.get(vehicle.modelCode)!;
    const trait = this.trait(driver);
    const costPln = km * model.costPerKm;
    this.s.pendingEnergy += costPln;
    this.s.hour.energyAndFuelCost += costPln;
    this.s.budget -= costPln;
    this.recordNet(-costPln);
    if (vehicle.category === "ELECTRIC_BUS") {
      const used = (km * model.energyConsumptionPerKm * trait.energyMultiplier * segment.congestionFactor) / model.batteryCapacityKwh;
      vehicle.energy = clamp(vehicle.energy - used * 100, 0, 100);
    } else if (vehicle.category === "DIESEL_BUS") {
      const used = (km * model.energyConsumptionPerKm * trait.energyMultiplier) / model.fuelTankCapacityLiters;
      vehicle.energy = clamp(vehicle.energy - used * 100, 0, 100);
    } else if (vehicle.category === "TRAM") {
      if (!segment.hasPowerSupply && segment.type === "TRAM_TRACK") {
        vehicle.autonomousKm = Math.max(0, vehicle.autonomousKm - km);
        vehicle.energy = model.hasAutonomousBattery ? clamp((vehicle.autonomousKm / 3) * 100, 0, 100) : 0;
      } else if (model.hasAutonomousBattery) {
        vehicle.autonomousKm = Math.min(3, vehicle.autonomousKm + km * 0.4);
        vehicle.energy = clamp((vehicle.autonomousKm / 3) * 100, 0, 100);
      } else {
        vehicle.energy = 100;
      }
    }
  }

  private moveVehicles(dt: number) {
    for (const vehicle of Object.values(this.s.vehicles)) {
      if (vehicle.state === "IN_DEPOT_RESERVE" || !vehicle.routeId) continue;
      const route = this.s.routes[vehicle.routeId];
      if (!route || route.path.length === 0) continue;
      const driver = vehicle.driverId ? this.s.drivers[vehicle.driverId] : undefined;
      if (vehicle.broken) {
        vehicle.state = "BROKEN_DOWN";
        vehicle.delayMinutes += dt / 60;
        continue;
      }
      if (vehicle.chargingSeconds > 0) {
        vehicle.chargingSeconds -= dt;
        vehicle.energy = clamp(vehicle.energy + 1.5 * dt, 0, 100);
        vehicle.state = vehicle.chargingSeconds > 0 ? "CHARGING" : "IN_TRANSIT";
        continue;
      }
      if (vehicle.holdSeconds > 0) {
        vehicle.holdSeconds = Math.max(0, vehicle.holdSeconds - dt);
        vehicle.delayMinutes = Math.max(0, vehicle.delayMinutes - dt / 120);
        vehicle.state = "IN_TRANSIT";
        continue;
      }
      if (!driver || !this.canDrive(driver)) {
        vehicle.delayMinutes += dt / 60;
        vehicle.state = "DELAYED";
        continue;
      }
      let remaining = dt;
      let guard = 0;
      let stalled = false;
      let ratioSum = 0;
      let ratioCount = 0;
      while (remaining > 0.01 && guard++ < 24) {
        const segment = this.currentSegment(vehicle);
        if (!segment) break;
        const speed = this.effectiveSpeed(vehicle, segment, driver);
        if (speed <= 0) {
          stalled = true;
          break;
        }
        ratioSum += speed / Math.max(1, segment.baseSpeedKmh / Math.max(1, segment.baseCongestion));
        ratioCount += 1;
        const distanceKm = (speed * remaining) / 3600;
        const leftKm = segment.lengthKm * (1 - vehicle.progress);
        if (distanceKm < leftKm) {
          vehicle.progress += distanceKm / Math.max(0.001, segment.lengthKm);
          this.consumeEnergy(vehicle, distanceKm, segment, driver);
          remaining = 0;
        } else {
          this.consumeEnergy(vehicle, leftKm, segment, driver);
          remaining -= (leftKm / speed) * 3600;
          const arrivedAt = vehicle.reverse ? segment.fromNodeId : segment.toNodeId;
          this.advanceAlongRoute(vehicle);
          this.arriveAtStop(vehicle, arrivedAt);
          if (vehicle.chargingSeconds > 0 || vehicle.holdSeconds > 0) break;
        }
      }
      if (stalled) {
        vehicle.delayMinutes += dt / 60;
      } else if (ratioCount > 0) {
        const ratio = ratioSum / ratioCount;
        if (ratio < 0.7) vehicle.delayMinutes += (dt / 60) * (1 - ratio) * 0.9;
        else vehicle.delayMinutes = Math.max(0, vehicle.delayMinutes - (dt / 60) * 0.25);
      }
      if (vehicle.chargingSeconds <= 0) vehicle.state = vehicle.delayMinutes >= 3 ? "DELAYED" : "IN_TRANSIT";
      this.updateVehiclePosition(vehicle);
    }
  }

  private advanceAlongRoute(vehicle: SimVehicle) {
    const route = this.s.routes[vehicle.routeId!];
    vehicle.progress = 0;
    if (!vehicle.reverse) {
      if (vehicle.pathIndex + 1 < route.path.length) {
        vehicle.pathIndex += 1;
        return;
      }
      const pair = route.pairRouteId ? this.s.routes[route.pairRouteId] : null;
      if (pair && pair.path.length > 0 && !route.custom) {
        vehicle.routeId = pair.id;
        vehicle.pathIndex = 0;
        return;
      }
      vehicle.reverse = true;
      return;
    }
    if (vehicle.pathIndex > 0) {
      vehicle.pathIndex -= 1;
      return;
    }
    vehicle.reverse = false;
  }

  private arriveAtStop(vehicle: SimVehicle, stopId: string) {
    const stop = this.s.stops[stopId];
    const route = vehicle.routeId ? this.s.routes[vehicle.routeId] : null;
    if (!stop || !route) return;
    if (vehicle.category === "ELECTRIC_BUS" && stop.pantographCharger && vehicle.energy < 35) {
      vehicle.chargingSeconds = (100 - vehicle.energy) / 1.5;
    }
    if (vehicle.category === "DIESEL_BUS" && stop.terminalLoop && vehicle.energy < 15) {
      vehicle.energy = 100;
    }
    if (!this.routeStopSets.get(route.id)?.has(stopId)) return;
    const alight = Math.round(vehicle.passengers * (0.18 + this.random() * 0.22));
    vehicle.passengers = Math.max(0, vehicle.passengers - alight);
    const free = vehicle.capacity - vehicle.passengers;
    const waiting = Math.floor(stop.waiting);
    const boarded = Math.max(0, Math.min(waiting, free));
    stop.waiting = Math.max(0, stop.waiting - boarded);
    vehicle.passengers += boarded;
    const perf = (this.s.linePerformance[route.lineNumber] ??= { carried: 0, leftBehind: 0, arrivals: 0, onTime: 0 });
    perf.carried += boarded;
    perf.arrivals += 1;
    if (vehicle.delayMinutes < 3) perf.onTime += 1;
    if (waiting > boarded) perf.leftBehind += Math.min(60, waiting - boarded);
    const revenue = boarded * TICKET_PRICE;
    this.s.budget += revenue;
    this.s.pendingTickets += revenue;
    this.s.hour.ticketRevenue += revenue;
    this.recordNet(revenue);
  }

  private updateDrivers(dt: number) {
    const dtMin = dt / 60;
    for (const driver of Object.values(this.s.drivers)) {
      const vehicle = driver.vehicleId ? this.s.vehicles[driver.vehicleId] : null;
      const trait = this.trait(driver);
      const onDutyWage = driver.state !== "RESTING" ? driver.hourlyWagePln * (dtMin / 60) * (driver.state === "OVERTIME" ? 1.5 : 1) : 0;
      if (onDutyWage > 0) {
        this.s.pendingWages += onDutyWage;
        this.s.hour.driverWagesAndOvertime += onDutyWage;
        this.s.budget -= onDutyWage;
        this.recordNet(-onDutyWage);
      }
      if (driver.state === "ON_MANDATORY_BREAK") {
        driver.breakRemaining = Math.max(0, driver.breakRemaining - dtMin);
        driver.fatigue = clamp(driver.fatigue - dtMin * 0.6, 0, 100);
        driver.stress = clamp(driver.stress - dtMin * 0.5, 0, 100);
        if (driver.breakRemaining <= 0) {
          driver.continuous = 0;
          driver.state = vehicle ? "ON_DUTY_DRIVING" : "RESTING";
        }
        continue;
      }
      if (driver.state === "REFUSED_TO_WORK") {
        driver.stress = clamp(driver.stress - dtMin * 0.2, 0, 100);
        continue;
      }
      if (!vehicle || vehicle.state === "IN_DEPOT_RESERVE") {
        driver.state = "RESTING";
        driver.fatigue = clamp(driver.fatigue - dtMin * 0.35, 0, 100);
        driver.stress = clamp(driver.stress - dtMin * 0.3, 0, 100);
        continue;
      }
      driver.continuous += dtMin;
      driver.shift += dtMin;
      driver.fatigue = clamp(driver.fatigue + dtMin * (0.11 + (driver.continuous > 200 ? 0.12 : 0)), 0, 100);
      const stressGain = dtMin * 0.04 * trait.stressMultiplier * (vehicle.delayMinutes >= 3 ? 4 : 1);
      driver.stress = clamp(driver.stress + stressGain - dtMin * 0.02, 0, 100);
      if (driver.continuous >= MAX_CONTINUOUS) {
        driver.state = "ON_MANDATORY_BREAK";
        driver.breakRemaining = 45;
        this.emit(
          "DRIVER_ON_BREAK",
          `${driver.firstName} ${driver.lastName} (${vehicle.sideNumber}) przekroczył 4,5 h jazdy i zjeżdża na obowiązkową przerwę. Pojazd stoi.`,
          "warning",
        );
      } else if (driver.shift > STANDARD_SHIFT + MAX_OVERTIME) {
        driver.state = "REFUSED_TO_WORK";
        this.emit("DRIVER_ON_BREAK", `${driver.firstName} ${driver.lastName} osiągnął limit 10 h i kończy pracę.`, "danger");
      } else if (driver.shift > STANDARD_SHIFT) {
        if (!trait.allowsOvertime) {
          driver.state = "REFUSED_TO_WORK";
          this.emit(
            "DRIVER_ON_BREAK",
            `${driver.firstName} ${driver.lastName} (Twardy Związkowiec) odmawia jazdy po 8 h zmiany. ${vehicle.sideNumber} stoi.`,
            "danger",
          );
        } else {
          driver.state = "OVERTIME";
        }
      } else {
        driver.state = "ON_DUTY_DRIVING";
      }
    }
  }

  private updateIncidents() {
    for (const incident of Object.values(this.s.incidents)) {
      if (!incident.active) continue;
      incident.remainingTicks -= 1;
      if (incident.remainingTicks <= 0) this.resolveIncidentInternal(incident, "Zdarzenie wygasło");
    }
  }

  private applyEventImpact(districtId: string, type: DispatchEventType, baseDelta: number) {
    const district = this.districts.get(districtId);
    if (!district) return 0;
    const multiplier =
      type === "DELAY_OCCURRED"
        ? district.punctualityWeight
        : type === "ECO_VEHICLE_DEPLOYED" || type === "DIESEL_IN_CENTER"
          ? district.ecoFleetWeight
          : type === "OVERCROWDING"
            ? district.overcrowdingWeight
            : district.replacementSpeedWeight;
    const weighted = baseDelta * multiplier;
    this.s.satisfaction[districtId] = clamp((this.s.satisfaction[districtId] ?? 75) + weighted, 0, 100);
    return weighted;
  }

  private vehicleDistrict(vehicle: SimVehicle) {
    const segment = this.currentSegment(vehicle);
    if (!segment) return null;
    return this.s.stops[vehicle.reverse ? segment.fromNodeId : segment.toNodeId]?.districtId ?? null;
  }

  private updateDistricts(dt: number) {
    const dtMin = dt / 60;
    const delayedByDistrict = new Map<string, number>();
    const dieselInCenter = new Set<string>();
    for (const vehicle of Object.values(this.s.vehicles)) {
      if (!vehicle.routeId || vehicle.state === "IN_DEPOT_RESERVE") continue;
      const districtId = this.vehicleDistrict(vehicle);
      if (!districtId) continue;
      if (vehicle.delayMinutes >= 3) delayedByDistrict.set(districtId, (delayedByDistrict.get(districtId) ?? 0) + 1);
      if (vehicle.category === "DIESEL_BUS" && this.districts.get(districtId)?.name.startsWith("I ")) dieselInCenter.add(districtId);
    }
    const waitingByDistrict = new Map<string, { sum: number; count: number }>();
    for (const stopId of this.servedStops) {
      const stop = this.s.stops[stopId];
      const entry = waitingByDistrict.get(stop.districtId) ?? { sum: 0, count: 0 };
      entry.sum += stop.waiting;
      entry.count += 1;
      waitingByDistrict.set(stop.districtId, entry);
    }
    let worst: { districtId: string; type: DispatchEventType; delta: number } | null = null;
    for (const district of this.districts.values()) {
      const current = this.s.satisfaction[district.id] ?? 75;
      this.s.satisfaction[district.id] = current + (76 - current) * Math.min(1, 0.006 * dtMin);
      const delayed = delayedByDistrict.get(district.id) ?? 0;
      if (delayed > 0) {
        const delta = this.applyEventImpact(district.id, "DELAY_OCCURRED", -0.1 * delayed * dtMin);
        if (!worst || delta < worst.delta) worst = { districtId: district.id, type: "DELAY_OCCURRED", delta };
      }
      const waiting = waitingByDistrict.get(district.id);
      if (waiting && waiting.count > 0 && waiting.sum / waiting.count > 70) {
        const delta = this.applyEventImpact(district.id, "OVERCROWDING", -0.06 * dtMin);
        if (!worst || delta < worst.delta) worst = { districtId: district.id, type: "OVERCROWDING", delta };
      }
      if (dieselInCenter.has(district.id)) {
        const delta = this.applyEventImpact(district.id, "DIESEL_IN_CENTER", -0.05 * dtMin);
        if (!worst || delta < worst.delta) worst = { districtId: district.id, type: "DIESEL_IN_CENTER", delta };
      }
    }
    const now = Date.now();
    if (worst && now - this.lastPassiveCommentAt > 12000 && this.random() < 0.3) {
      const district = this.districts.get(worst.districtId)!;
      const recent = this.s.spotted.slice(0, 6);
      let message = eventComment(worst.type, false, district.name, this.random);
      for (let attempt = 0; attempt < 4 && recent.some((c) => c.message === message); attempt++) {
        message = eventComment(worst.type, false, district.name, this.random);
      }
      if (!recent.some((c) => c.message === message)) {
        this.lastPassiveCommentAt = now;
        const points = -Math.max(2, Math.round(Math.abs(worst.delta) * 30));
        this.pushComment(district.name, message, clamp(points, -12, -2), "ANGRY");
      }
    }
  }

  private maybeAmbientComment() {
    const now = Date.now();
    if (now - this.lastAmbientCommentAt < 22000 || this.random() > 0.08) return;
    this.lastAmbientCommentAt = now;
    const districts = [...this.districts.values()];
    const district = districts[Math.floor(this.random() * districts.length)];
    const positive = this.random() < 0.6;
    this.pushComment(district.name, ambientComment(this.random), positive ? 2 : 0, positive ? "POSITIVE" : "NEUTRAL");
  }

  private pushComment(districtName: string, message: string, points: number, sentiment: Sentiment) {
    const comment: CitizenCommentDTO = {
      id: randomUUID(),
      authorHandle: pickHandle(sentiment, this.random),
      districtName: shortDistrictName(districtName),
      message,
      pointsDelta: Math.round(points),
      sentiment,
      timestamp: formatClock(this.s.clockSeconds),
    };
    this.s.spotted.unshift(comment);
    this.s.spotted = this.s.spotted.slice(0, 80);
    this.publish("/topic/spotted", comment);
    return comment;
  }

  private recordNet(amount: number) {
    const minute = Math.floor(this.s.clockSeconds / 60);
    const last = this.s.netByMinute[this.s.netByMinute.length - 1];
    if (last && last.minute === minute) last.net += amount;
    else this.s.netByMinute.push({ minute, net: amount });
    const cutoff = minute - 60;
    while (this.s.netByMinute.length > 0 && this.s.netByMinute[0].minute <= cutoff) this.s.netByMinute.shift();
  }

  private addTransaction(amount: number, title: string) {
    const transaction: BudgetTransactionDTO = {
      id: randomUUID(),
      amountPln: round(amount, 2),
      title,
      simulatedClock: formatClock(this.s.clockSeconds),
      timestamp: new Date().toISOString(),
    };
    this.s.transactions.unshift(transaction);
    this.s.transactions = this.s.transactions.slice(0, 80);
  }

  private spend(amount: number, reason: string) {
    if (this.s.budget < amount) {
      throw new ApiError(409, `Brak środków: potrzeba ${formatPln(amount)}, na koncie ${formatPln(this.s.budget)}.`);
    }
    this.s.budget -= amount;
    this.addTransaction(-amount, reason);
  }

  private updateEconomy(previous: number, current: number) {
    const quarter = (t: number) => Math.floor(t / 900);
    const hour = (t: number) => Math.floor(t / 3600);
    if (quarter(current) !== quarter(previous)) {
      if (this.s.pendingTickets > 0) this.addTransaction(this.s.pendingTickets, "Bilety (ostatnie 15 min)");
      if (this.s.pendingEnergy > 0) this.addTransaction(-this.s.pendingEnergy, "Energia trakcyjna i paliwo");
      this.s.pendingTickets = 0;
      this.s.pendingEnergy = 0;
    }
    if (hour(current) !== hour(previous)) {
      const subsidy = round(this.s.score * 450, 2);
      this.s.budget += subsidy;
      this.recordNet(subsidy);
      this.s.hour.citySubsidy += subsidy;
      this.addTransaction(subsidy, "Dotacja: Urząd Miasta Krakowa");
      if (this.s.pendingWages > 0) this.addTransaction(-this.s.pendingWages, "Wypłaty kierowców (godzina)");
      this.s.pendingWages = 0;
      this.s.hourlyHistory.push({
        hourLabel: this.s.hour.hourLabel,
        ticketRevenue: Math.round(this.s.hour.ticketRevenue),
        citySubsidy: Math.round(this.s.hour.citySubsidy),
        energyAndFuelCost: Math.round(this.s.hour.energyAndFuelCost),
        driverWagesAndOvertime: Math.round(this.s.hour.driverWagesAndOvertime),
      });
      this.s.hourlyHistory = this.s.hourlyHistory.slice(-12);
      this.s.hour = {
        hourLabel: formatClock(hour(current) * 3600),
        ticketRevenue: 0,
        citySubsidy: 0,
        energyAndFuelCost: 0,
        driverWagesAndOvertime: 0,
      };
      if (this.s.budget < 250_000) {
        this.emit("BUDGET_ALERT", `Budżet spadł do ${formatPln(this.s.budget)}. Ogranicz wydatki.`, "danger");
      }
    }
  }

  private citySatisfaction() {
    let sum = 0;
    let weights = 0;
    for (const district of this.districts.values()) {
      sum += (this.s.satisfaction[district.id] ?? 75) * district.populationWeight;
      weights += district.populationWeight;
    }
    return weights > 0 ? sum / weights : 75;
  }

  private punctuality() {
    const active = Object.values(this.s.vehicles).filter((v) => v.routeId && v.state !== "IN_DEPOT_RESERVE");
    if (active.length === 0) return 100;
    return (active.filter((v) => v.delayMinutes < 3).length / active.length) * 100;
  }

  private recomputeRating(immediate: boolean, dt = 0) {
    const target = this.citySatisfaction() * 0.7 + this.punctuality() * 0.3;
    if (immediate) this.s.score = target;
    else this.s.score += (target - this.s.score) * Math.min(1, 0.04 * (dt / 60));
    this.s.score = clamp(this.s.score, 0, 100);
    if (dt > 0) this.s.xp += (dt / 60) * (this.s.score / 40);
    const next = rankFor(this.s.score);
    if (next !== this.s.rank) {
      const up = RANK_ORDER.indexOf(next) > RANK_ORDER.indexOf(this.s.rank);
      this.s.rank = next;
      if (!immediate) {
        this.emit(
          "RANK_CHANGED",
          up ? `Awans! Nowa ranga: ${RANK_LABELS[next]}.` : `Spadek rangi: ${RANK_LABELS[next]}. Mieszkańcy tracą cierpliwość.`,
          up ? "success" : "warning",
        );
      }
    }
  }

  private emit(kind: DispatchFeedEventKind, message: string, tone: DispatchFeedEventDTO["tone"]) {
    this.eventCounter += 1;
    const event: DispatchFeedEventDTO = {
      id: `${Date.now()}-${this.eventCounter}`,
      kind,
      message,
      tone,
      simulatedClock: formatClock(this.s.clockSeconds),
    };
    this.publish("/topic/events", event);
  }

  private runStrategies() {
    if (this.s.tick % 30 === 0) this.driverReliefStrategy();
    if (this.s.tick % 20 === 5) this.antiBunchingStrategy();
  }

  private hasPendingFor(subjectKey: string) {
    return this.s.recommendations.some((r) => r.status === "PENDING" && r.subjectKey === subjectKey);
  }

  private freshDriverFor(vehicle: SimVehicle, exclude: string[] = []) {
    const required: LicenseType = vehicle.category === "TRAM" ? "TRAM" : "BUS";
    return Object.values(this.s.drivers)
      .filter((d) => d.state === "RESTING" && !d.vehicleId && !exclude.includes(d.id) && d.licenses.includes(required))
      .filter((d) => d.fatigue < 45 && d.shift < STANDARD_SHIFT - 60)
      .sort((a, b) => a.fatigue - b.fatigue)[0];
  }

  private driverReliefStrategy() {
    for (const driver of Object.values(this.s.drivers)) {
      if (!driver.vehicleId) continue;
      if (driver.state !== "ON_DUTY_DRIVING" && driver.state !== "OVERTIME") continue;
      const approaching = driver.continuous >= 250 || driver.shift >= 460;
      if (!approaching) continue;
      const subjectKey = `relief:${driver.id}`;
      if (this.hasPendingFor(subjectKey)) continue;
      const vehicle = this.s.vehicles[driver.vehicleId];
      const route = vehicle.routeId ? this.s.routes[vehicle.routeId] : null;
      const fresh = this.freshDriverFor(vehicle);
      const districtId = this.vehicleDistrict(vehicle);
      const continuousText = `${Math.floor(driver.continuous / 60)} h ${Math.round(driver.continuous % 60)} min`;
      const shiftLimit = driver.shift >= 460;
      this.createRecommendation({
        title: `Podmiana kierowcy — linia ${route?.lineNumber ?? "?"} (${vehicle.sideNumber})`,
        aiJustification: shiftLimit
          ? `${driver.firstName} ${driver.lastName} ma ${Math.round(driver.shift)} min zmiany. ${this.trait(driver).allowsOvertime ? "Za chwilę wejdzie w nadgodziny (×1,5 stawki)." : "Jako Twardy Związkowiec odmówi jazdy po 480 min."} ${fresh ? `Rezerwa: ${fresh.firstName} ${fresh.lastName} (zmęczenie ${Math.round(fresh.fatigue)}%).` : "Brak wolnego kierowcy w rezerwie — zrekrutuj nowego."}`
          : `Tachograf: ${continuousText} jazdy ciągłej z limitu 4 h 30 min. Bez podmiany pojazd stanie na 45 min przerwy. ${fresh ? `Rezerwa: ${fresh.firstName} ${fresh.lastName} (zmęczenie ${Math.round(fresh.fatigue)}%).` : "Brak wolnego kierowcy w rezerwie — zrekrutuj nowego."}`,
        confidenceScore: fresh ? 0.91 : 0.42,
        strategy: "DRIVER_RELIEF",
        severity: shiftLimit && !this.trait(driver).allowsOvertime ? "HIGH" : "MEDIUM",
        incidentId: null,
        subjectKey,
        focus: { lat: vehicle.lat, lng: vehicle.lng },
        previewPolyline: [],
        commands: [
          {
            type: "SWAP_FATIGUED_DRIVER",
            description: `Zmęczony kierowca ${driver.employeeCode} → przerwa, ${fresh ? `${fresh.employeeCode} przejmuje ${vehicle.sideNumber}` : "brak zmiennika"}`,
            estimatedCostPln: 180,
            payload: { vehicleId: vehicle.id, tiredDriverId: driver.id },
            undo: null,
          },
        ],
        impacts: districtId ? [{ districtId, type: "DELAY_OCCURRED", baseDelta: 0.8 }] : [],
      });
    }
  }

  private antiBunchingStrategy() {
    const byLine = new Map<string, SimVehicle[]>();
    for (const vehicle of Object.values(this.s.vehicles)) {
      if (!vehicle.routeId || vehicle.state === "IN_DEPOT_RESERVE") continue;
      const route = this.s.routes[vehicle.routeId];
      if (!route || route.custom) continue;
      const list = byLine.get(route.lineNumber) ?? [];
      list.push(vehicle);
      byLine.set(route.lineNumber, list);
    }
    for (const [line, vehicles] of byLine) {
      for (let i = 0; i < vehicles.length; i++) {
        for (let j = i + 1; j < vehicles.length; j++) {
          const a = vehicles[i];
          const b = vehicles[j];
          if (a.routeId !== b.routeId || a.reverse !== b.reverse) continue;
          if (haversineKm(a.lat, a.lng, b.lat, b.lng) > 0.25) continue;
          if (a.holdSeconds > 0 || b.holdSeconds > 0) continue;
          const leader = a.pathIndex + a.progress >= b.pathIndex + b.progress ? a : b;
          const follower = leader === a ? b : a;
          this.createBunchingRecommendation(line, leader, follower, null);
        }
      }
    }
  }

  private createBunchingRecommendation(line: string, leader: SimVehicle, follower: SimVehicle, incidentId: string | null) {
    const subjectKey = `bunching:${line}`;
    if (this.hasPendingFor(subjectKey)) return;
    const districtId = this.vehicleDistrict(leader);
    const segment = this.currentSegment(leader);
    const stopName = segment ? this.s.stops[segment.toNodeId]?.name : "najbliższym przystanku";
    this.createRecommendation({
      title: `Wyrównanie taktu linii ${line}`,
      aiJustification: `${leader.sideNumber} i ${follower.sideNumber} jadą w stadzie (< 250 m). Przytrzymanie ${leader.sideNumber} na przystanku ${stopName} przez 90 s rozładuje tłok i wyrówna odstępy.`,
      confidenceScore: 0.83,
      strategy: "ANTI_BUNCHING",
      severity: "MEDIUM",
      incidentId,
      subjectKey,
      focus: { lat: leader.lat, lng: leader.lng },
      previewPolyline: [],
      commands: [
        {
          type: "HOLD_VEHICLE_FOR_TACT",
          description: `Przytrzymaj ${leader.sideNumber} (linia ${line}) na 90 s`,
          estimatedCostPln: 0,
          payload: { vehicleId: leader.id, seconds: 90 },
          undo: null,
        },
      ],
      impacts: districtId ? [{ districtId, type: "OVERCROWDING", baseDelta: 1.2 }] : [],
    });
  }

  private createRecommendation(
    input: Omit<SimRecommendation, "id" | "status" | "createdAtClock" | "resolvedAtClock" | "totalCost" | "predictedDistrictImpact">,
  ) {
    const totalCost = input.commands.reduce((sum, c) => sum + c.estimatedCostPln, 0);
    const recommendation: SimRecommendation = {
      ...input,
      id: randomUUID(),
      status: "PENDING",
      createdAtClock: formatClock(this.s.clockSeconds),
      resolvedAtClock: null,
      totalCost,
      predictedDistrictImpact: this.describeImpacts(input.impacts),
    };
    this.s.recommendations.unshift(recommendation);
    this.s.recommendations = this.s.recommendations.slice(0, 60);
    this.publish("/topic/recommendations", this.recommendationDTO(recommendation));
    this.emit("RECOMMENDATION_CREATED", `Asystent: ${recommendation.title}`, "info");
    return recommendation;
  }

  private describeImpacts(impacts: SimRecommendation["impacts"]) {
    const merged = new Map<string, number>();
    for (const impact of impacts) {
      const district = this.districts.get(impact.districtId);
      if (!district) continue;
      const multiplier =
        impact.type === "DELAY_OCCURRED"
          ? district.punctualityWeight
          : impact.type === "OVERCROWDING"
            ? district.overcrowdingWeight
            : impact.type === "TEMP_LINE_LAUNCHED" || impact.type === "STOP_BUILT"
              ? district.replacementSpeedWeight
              : district.ecoFleetWeight;
      merged.set(district.id, (merged.get(district.id) ?? 0) + impact.baseDelta * multiplier);
    }
    return [...merged.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, delta]) => `${shortDistrictName(this.districts.get(id)!.name)} ${delta >= 0 ? "+" : ""}${delta.toFixed(1).replace(".", ",")}%`)
      .join(", ");
  }

  private recommendationDTO(r: SimRecommendation): DispatchRecommendationDTO {
    return {
      id: r.id,
      title: r.title,
      aiJustification: r.aiJustification,
      confidenceScore: r.confidenceScore,
      predictedDistrictImpact: r.predictedDistrictImpact,
      totalCost: r.totalCost,
      status: r.status,
      strategy: r.strategy,
      severity: r.severity,
      incidentId: r.incidentId,
      createdAtClock: r.createdAtClock,
      resolvedAtClock: r.resolvedAtClock,
      commands: r.commands.map((c) => ({ type: c.type, description: c.description, estimatedCostPln: c.estimatedCostPln })),
      focus: r.focus,
      previewPolyline: r.previewPolyline,
    };
  }

  private pathCoordinates(segmentIds: string[]): Coordinates[] {
    const coords: Coordinates[] = [];
    segmentIds.forEach((id, index) => {
      const segment = this.s.segments[id];
      if (!segment) return;
      const from = this.s.stops[segment.fromNodeId];
      const to = this.s.stops[segment.toNodeId];
      if (index === 0 && from) coords.push({ lat: from.lat, lng: from.lng });
      if (to) coords.push({ lat: to.lat, lng: to.lng });
    });
    return coords;
  }

  private findPathBetweenNames(fromName: string, toName: string, predicate: SegmentPredicate) {
    const from = this.graph.stopIdsByName(fromName);
    const to = this.graph.stopIdsByName(toName);
    if (from.length === 0 || to.length === 0) return [];
    return this.graph.findShortestPath(from, to, predicate, 120) ?? [];
  }

  private epicenterOf(segmentIds: string[], stopIds: string[]): Coordinates {
    const points: Coordinates[] = [];
    for (const id of segmentIds) {
      const segment = this.s.segments[id];
      if (!segment) continue;
      const a = this.s.stops[segment.fromNodeId];
      const b = this.s.stops[segment.toNodeId];
      if (a && b) points.push({ lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 });
    }
    for (const id of stopIds) {
      const stop = this.s.stops[id];
      if (stop) points.push({ lat: stop.lat, lng: stop.lng });
    }
    if (points.length === 0) return { lat: 50.0647, lng: 19.945 };
    return {
      lat: points.reduce((sum, p) => sum + p.lat, 0) / points.length,
      lng: points.reduce((sum, p) => sum + p.lng, 0) / points.length,
    };
  }

  private buildScenario(type: ScenarioType): SimIncident {
    const definition = SCENARIOS.find((s) => s.type === type)!;
    const tramTrack: SegmentPredicate = (s) => s.type === "TRAM_TRACK";
    const road: SegmentPredicate = (s) => s.type !== "TRAM_TRACK";
    const effects: SimEffect[] = [];
    const effect = (partial: Partial<SimEffect> & Pick<SimEffect, "type" | "description">): SimEffect => ({
      segmentIds: [],
      stopIds: [],
      amount: 0,
      vehicleId: null,
      saved: {},
      ...partial,
    });
    const pathIds = (a: string, b: string, predicate: SegmentPredicate) => {
      const found = [...this.findPathBetweenNames(a, b, predicate), ...this.findPathBetweenNames(b, a, predicate)];
      const ids = new Set<string>();
      for (const segment of found) {
        for (const parallel of this.graph.segmentsBetween(segment.fromNodeId, segment.toNodeId)) {
          if (predicate(parallel)) ids.add(parallel.id);
        }
      }
      return [...ids];
    };
    const corridor = (pairs: [string, string][], predicate: SegmentPredicate) => {
      const ids = new Set<string>();
      for (const [a, b] of pairs) {
        for (const from of this.graph.stopIdsByName(a)) {
          for (const to of this.graph.stopIdsByName(b)) {
            for (const segment of [...this.graph.segmentsBetween(from, to), ...this.graph.segmentsBetween(to, from)]) {
              if (predicate(segment)) ids.add(segment.id);
            }
          }
        }
      }
      return [...ids];
    };
    const parallelRoads = (ids: string[]) =>
      ids.flatMap((id) => {
        const segment = this.s.segments[id];
        return segment ? this.graph.segmentsBetween(segment.fromNodeId, segment.toNodeId).filter(road).map((s) => s.id) : [];
      });

    switch (type) {
      case "DLUGA_TRAM_BLOCKAGE": {
        const track = corridor(
          [
            ["Stary Kleparz", "Pędzichów"],
            ["Pędzichów", "Nowy Kleparz"],
            ["Stary Kleparz", "Nowy Kleparz"],
            ["Stary Kleparz", "Ulica Długa"],
            ["Ulica Długa", "Nowy Kleparz"],
            ["Ulica Długa", "Pędzichów"],
          ],
          tramTrack,
        );
        effects.push(effect({ type: "TRACK_BLOCKAGE", description: "Blokada torowiska Stary Kleparz – Nowy Kleparz (ul. Długa)", segmentIds: track }));
        effects.push(effect({ type: "CONGESTION_SPIKE", description: "Korek ×2,2 na ul. Długiej", segmentIds: parallelRoads(track), amount: 2.2 }));
        break;
      }
      case "BASZTOWA_RAIL_BUCKLING": {
        const track = corridor(
          [
            ["Stary Kleparz", "Basztowa LOT"],
            ["Basztowa LOT", "Lubicz"],
            ["Stary Kleparz", "Teatr Słowackiego"],
          ],
          tramTrack,
        );
        effects.push(effect({ type: "TRACK_BLOCKAGE", description: "Wybrzuszona szyna na ul. Basztowej", segmentIds: track }));
        effects.push(
          effect({
            type: "PASSENGER_SURGE",
            description: "+350 pasażerów na przystanku Teatr Bagatela",
            stopIds: this.graph.stopIdsByName("Teatr Bagatela"),
            amount: 350,
          }),
        );
        break;
      }
      case "MOGILSKIE_POWER_FAILURE": {
        const ids = new Set<string>();
        for (const name of ["Rondo Mogilskie", "Rondo Grzegórzeckie"]) {
          for (const stopId of this.graph.stopIdsByName(name)) {
            const stop = this.s.stops[stopId];
            for (const segment of this.graph.segmentsNear(stop.lat, stop.lng, 0.6, tramTrack)) ids.add(segment.id);
          }
        }
        effects.push(effect({ type: "POWER_GRID_FAILURE", description: "Brak napięcia w sieci trakcyjnej (Rondo Mogilskie / Grzegórzeckie)", segmentIds: [...ids] }));
        break;
      }
      case "TAURON_ARENA_CONCERT": {
        const arena = this.graph.stopIdsByPrefix("TAURON Arena");
        const stop = arena.length > 0 ? this.s.stops[arena[0]] : null;
        effects.push(effect({ type: "PASSENGER_SURGE", description: "+1800 pasażerów pod TAURON Areną", stopIds: arena, amount: 1800 }));
        if (stop) {
          const near = this.graph.segmentsNear(stop.lat, stop.lng, 0.7, road).map((s) => s.id);
          effects.push(effect({ type: "CONGESTION_SPIKE", description: "Korek ×2,8 wokół Areny", segmentIds: near, amount: 2.8 }));
        }
        break;
      }
      case "ALEJE_BUS_BUNCHING": {
        const ids = [...pathIds("AGH / UR", "Plac Inwalidów", road), ...pathIds("Plac Inwalidów", "Nowy Kleparz", road)];
        effects.push(effect({ type: "CONGESTION_SPIKE", description: "Paraliż ×3,9 na Alejach Trzech Wieszczów", segmentIds: ids, amount: 3.9 }));
        break;
      }
    }

    const segmentIds = effects.flatMap((e) => e.segmentIds);
    const stopIds = effects.flatMap((e) => e.stopIds);
    return {
      id: randomUUID(),
      title: definition.title,
      description: definition.description,
      scenarioType: type,
      severity: definition.severity,
      epicenter: this.epicenterOf(segmentIds.length > 0 ? segmentIds : [], stopIds),
      remainingTicks: definition.durationTicks,
      totalTicks: definition.durationTicks,
      active: false,
      effects,
    };
  }

  private applyEffect(effect: SimEffect) {
    switch (effect.type) {
      case "TRACK_BLOCKAGE":
        for (const id of effect.segmentIds) {
          const segment = this.s.segments[id];
          if (!segment) continue;
          effect.saved[id] = segment.blocked;
          segment.blocked = true;
        }
        break;
      case "POWER_GRID_FAILURE":
        for (const id of effect.segmentIds) {
          const segment = this.s.segments[id];
          if (!segment) continue;
          effect.saved[id] = segment.hasPowerSupply;
          segment.hasPowerSupply = false;
        }
        break;
      case "CONGESTION_SPIKE":
        for (const id of effect.segmentIds) {
          const segment = this.s.segments[id];
          if (!segment) continue;
          effect.saved[id] = segment.congestionFactor;
          segment.congestionFactor = Math.max(segment.congestionFactor, segment.baseCongestion * effect.amount);
        }
        break;
      case "PASSENGER_SURGE": {
        const share = effect.amount / Math.max(1, effect.stopIds.length);
        for (const id of effect.stopIds) {
          const stop = this.s.stops[id];
          if (stop) stop.waiting += share;
        }
        break;
      }
      case "VEHICLE_BREAKDOWN":
        if (effect.vehicleId && this.s.vehicles[effect.vehicleId]) this.s.vehicles[effect.vehicleId].broken = true;
        break;
    }
  }

  private revertEffect(effect: SimEffect) {
    switch (effect.type) {
      case "TRACK_BLOCKAGE":
        for (const id of effect.segmentIds) {
          const segment = this.s.segments[id];
          if (segment) segment.blocked = Boolean(effect.saved[id] ?? false);
        }
        break;
      case "POWER_GRID_FAILURE":
        for (const id of effect.segmentIds) {
          const segment = this.s.segments[id];
          if (segment) segment.hasPowerSupply = Boolean(effect.saved[id] ?? true);
        }
        break;
      case "CONGESTION_SPIKE":
        for (const id of effect.segmentIds) {
          const segment = this.s.segments[id];
          if (segment) segment.congestionFactor = Number(effect.saved[id] ?? segment.baseCongestion);
        }
        break;
      case "PASSENGER_SURGE":
        break;
      case "VEHICLE_BREAKDOWN":
        if (effect.vehicleId && this.s.vehicles[effect.vehicleId]) {
          const vehicle = this.s.vehicles[effect.vehicleId];
          vehicle.broken = false;
          vehicle.state = "IN_TRANSIT";
        }
        break;
    }
  }

  private affectedRoutes(segmentIds: Set<string>, onlyWithVehicles = true) {
    const active = new Set(
      Object.values(this.s.vehicles)
        .filter((v) => v.routeId && v.state !== "IN_DEPOT_RESERVE")
        .map((v) => v.routeId!),
    );
    return Object.values(this.s.routes).filter(
      (route) => (!onlyWithVehicles || active.has(route.id)) && route.path.some((id) => segmentIds.has(id)),
    );
  }

  private computeDetour(route: SimRoute, badSegments: Set<string>) {
    const first = route.path.findIndex((id) => badSegments.has(id));
    if (first < 0) return null;
    let last = first;
    for (let i = route.path.length - 1; i >= first; i--) {
      if (badSegments.has(route.path[i])) {
        last = i;
        break;
      }
    }
    const startNode = this.s.segments[route.path[first]].fromNodeId;
    const endNode = this.s.segments[route.path[last]].toNodeId;
    const predicate = route.routeType === "PERMANENT_TRAM" ? tramTraversable : busTraversable;
    const detour = this.graph.findShortestPath([startNode], [endNode], (s) => predicate(s) && !badSegments.has(s.id), 90);
    if (!detour || detour.length === 0) return null;
    const newPath = [...route.path.slice(0, first), ...detour.map((s) => s.id), ...route.path.slice(last + 1)];
    return { first, last, detourIds: detour.map((s) => s.id), newPath };
  }

  private generateIncidentRecommendations(incident: SimIncident) {
    if (!incident.active) return;
    const badSegments = new Set(
      incident.effects.filter((e) => e.type === "TRACK_BLOCKAGE" || e.type === "POWER_GRID_FAILURE").flatMap((e) => e.segmentIds),
    );
    const impactedDistricts = new Set<string>();
    for (const id of badSegments) {
      const segment = this.s.segments[id];
      if (segment) impactedDistricts.add(this.s.stops[segment.fromNodeId].districtId);
    }
    for (const effect of incident.effects) for (const stopId of effect.stopIds) impactedDistricts.add(this.s.stops[stopId].districtId);

    if (incident.scenarioType === "ALEJE_BUS_BUNCHING") {
      const congested = new Set(incident.effects.flatMap((e) => e.segmentIds));
      const routes = this.affectedRoutes(congested);
      const candidates = Object.values(this.s.vehicles).filter((v) => v.routeId && routes.some((r) => r.id === v.routeId));
      const byLine = new Map<string, SimVehicle[]>();
      for (const vehicle of candidates) {
        const line = this.s.routes[vehicle.routeId!].lineNumber;
        byLine.set(line, [...(byLine.get(line) ?? []), vehicle]);
      }
      const pair = [...byLine.entries()].find(([, list]) => list.length >= 2);
      if (pair) {
        const [line, list] = pair;
        const [leader, follower] = list;
        follower.routeId = leader.routeId;
        follower.reverse = leader.reverse;
        follower.pathIndex = leader.pathIndex;
        follower.progress = Math.max(0, leader.progress - 0.25);
        this.updateVehiclePosition(follower);
        this.createBunchingRecommendation(line, leader, follower, incident.id);
      } else if (routes.length > 0) {
        const vehicle = candidates[0];
        if (vehicle) this.createBunchingRecommendation(this.s.routes[vehicle.routeId!].lineNumber, vehicle, vehicle, incident.id);
      }
      return;
    }

    const tramRoutes = this.affectedRoutes(badSegments).filter((r) => r.routeType === "PERMANENT_TRAM");
    const lines = [...new Set(tramRoutes.map((r) => r.lineNumber))].slice(0, 3);
    const reroutes: SimCommand[] = [];
    const detourPolyline: Coordinates[] = [];
    for (const line of lines) {
      const changes: { routeId: string; newPath: string[] }[] = [];
      let via: string[] = [];
      for (const route of tramRoutes.filter((r) => r.lineNumber === line)) {
        const detour = this.computeDetour(route, badSegments);
        if (!detour) continue;
        changes.push({ routeId: route.id, newPath: detour.newPath });
        if (via.length === 0) {
          via = [...new Set(detour.detourIds.slice(0, -1).map((id) => this.s.stops[this.s.segments[id].toNodeId]?.name).filter(Boolean))].slice(0, 3);
        }
        if (detourPolyline.length === 0) detourPolyline.push(...this.pathCoordinates(detour.detourIds));
      }
      if (changes.length === 0) continue;
      reroutes.push({
        type: "REROUTE_LINE",
        description: `Linia ${line}: objazd przez ${via.length > 0 ? via.join(", ") : "sąsiednie torowisko"}${changes.length > 1 ? " (oba kierunki)" : ""}`,
        estimatedCostPln: 9_500 * changes.length,
        payload: { routes: changes },
        undo: null,
      });
    }

    const lajkonik =
      incident.scenarioType === "MOGILSKIE_POWER_FAILURE"
        ? Object.values(this.s.vehicles).find(
            (v) => v.modelCode === "LAJKONIK" && v.routeId && tramRoutes.some((r) => r.id === v.routeId),
          )
        : undefined;

    const tempLine = this.planTemporaryLine(incident, tramRoutes, badSegments);
    const affectedLinesText = lines.length > 0 ? lines.join(", ") : "tramwajowe w rejonie";
    const impacts = [...impactedDistricts].map((districtId) => ({ districtId, type: "TEMP_LINE_LAUNCHED" as DispatchEventType, baseDelta: 2.6 }));
    const delayImpacts = [...impactedDistricts].map((districtId) => ({ districtId, type: "DELAY_OCCURRED" as DispatchEventType, baseDelta: 1.6 }));

    if (incident.scenarioType === "TAURON_ARENA_CONCERT") {
      if (tempLine) {
        this.createRecommendation({
          title: `Linia zastępcza ${tempLine.lineNumber} spod TAURON Areny`,
          aiJustification: `Na przystanku czeka ~1800 osób, a kursowe linie zabiorą najwyżej 400. ${tempLine.vehicles} rezerwowe autobusy z zajezdni rozwiozą tłum do Ronda Mogilskiego w ${Math.round(tempLine.minutes)} min.`,
          confidenceScore: 0.92,
          strategy: "TEMPORARY_BUS_LINE",
          severity: incident.severity,
          incidentId: incident.id,
          subjectKey: `incident:${incident.id}:temp`,
          focus: incident.epicenter,
          previewPolyline: tempLine.polyline,
          commands: [tempLine.command],
          impacts,
        });
      }
      return;
    }

    if (lajkonik) {
      this.createRecommendation({
        title: `Przejazd autonomiczny Lajkonika ${lajkonik.sideNumber}`,
        aiJustification: `${lajkonik.sideNumber} ma baterię autonomiczną (3 km zasięgu) — przejedzie odcinek bez napięcia bez zmiany trasy. Zwykłe tramwaje linii ${affectedLinesText} staną przed strefą awarii.`,
        confidenceScore: 0.88,
        strategy: "DYNAMIC_REROUTE",
        severity: incident.severity,
        incidentId: incident.id,
        subjectKey: `incident:${incident.id}:lajkonik`,
        focus: incident.epicenter,
        previewPolyline: [],
        commands: [
          {
            type: "REROUTE_LINE",
            description: `${lajkonik.sideNumber}: jazda na baterii przez strefę bez zasilania, bez zmiany trasy`,
            estimatedCostPln: 0,
            payload: { routeId: lajkonik.routeId },
            undo: null,
          },
        ],
        impacts: delayImpacts,
      });
    }

    if (reroutes.length > 0 || tempLine) {
      const commands = [...reroutes, ...(tempLine ? [tempLine.command] : [])];
      const reroutedLines = [
        ...new Set(reroutes.map((c) => /^Linia (\S+):/.exec(c.description)?.[1]).filter(Boolean)),
      ];
      const title =
        reroutedLines.length > 0 && tempLine
          ? `Objazd linii ${reroutedLines.join(", ")} + linia zastępcza ${tempLine.lineNumber}`
          : reroutedLines.length > 0
            ? `Objazd linii ${reroutedLines.join(", ")}`
            : `Linia zastępcza ${tempLine!.lineNumber} za tramwaje ${affectedLinesText}`;
      this.createRecommendation({
        title,
        aiJustification: `Linie ${affectedLinesText} utknęły — ${incident.effects[0]?.description ?? "blokada w sieci"}. ${reroutes.length > 0 ? "Objazd sąsiednim torowiskiem przywróci kursowanie" : "Brak przejezdnego objazdu torowego"}${tempLine ? `, a ${tempLine.vehicles} autobusy linii ${tempLine.lineNumber} „Za Tramwaj” obsłużą odcięte przystanki.` : "."}`,
        confidenceScore: reroutes.length > 0 && tempLine ? 0.94 : 0.86,
        strategy: reroutes.length > 0 ? "DYNAMIC_REROUTE" : "TEMPORARY_BUS_LINE",
        severity: incident.severity,
        incidentId: incident.id,
        subjectKey: `incident:${incident.id}:full`,
        focus: incident.epicenter,
        previewPolyline: tempLine?.polyline.length ? tempLine.polyline : detourPolyline,
        commands,
        impacts: [...impacts, ...delayImpacts],
      });
    }

    if (tempLine && reroutes.length > 0) {
      this.createRecommendation({
        title: `Wariant oszczędny: tylko linia ${tempLine.lineNumber}`,
        aiJustification: `Bez objazdu tramwajów — autobusy ${tempLine.lineNumber} przejmą pasażerów z odciętego odcinka. Taniej o ${formatPln(reroutes.reduce((s, c) => s + c.estimatedCostPln, 0))}, ale tramwaje ${affectedLinesText} pozostaną zablokowane.`,
        confidenceScore: 0.71,
        strategy: "TEMPORARY_BUS_LINE",
        severity: incident.severity,
        incidentId: incident.id,
        subjectKey: `incident:${incident.id}:temp`,
        focus: incident.epicenter,
        previewPolyline: tempLine.polyline,
        commands: [tempLine.command],
        impacts,
      });
    }
  }

  private planTemporaryLine(incident: SimIncident, tramRoutes: SimRoute[], badSegments: Set<string>) {
    let stopIds: string[] = [];
    if (incident.scenarioType === "TAURON_ARENA_CONCERT") {
      const arena = this.graph.stopIdsByPrefix("TAURON Arena");
      const target = this.graph.stopIdsByName("Rondo Mogilskie");
      const path = arena.length && target.length ? this.graph.findShortestPath(arena, target, busTraversable, 90) : null;
      if (path && path.length > 0) stopIds = [path[0].fromNodeId, ...path.map((s) => s.toNodeId)];
    } else {
      const route = tramRoutes[0];
      let raw: string[] = [];
      if (route) {
        const first = route.path.findIndex((id) => badSegments.has(id));
        let lastBad = first;
        route.path.forEach((id, index) => {
          if (badSegments.has(id)) lastBad = index;
        });
        const fromIndex = Math.max(0, first - 1);
        const toIndex = Math.min(route.path.length - 1, lastBad + 2);
        raw = [this.s.segments[route.path[fromIndex]].fromNodeId, ...route.path.slice(fromIndex, toIndex + 1).map((id) => this.s.segments[id].toNodeId)];
      } else if (incident.effects[0]?.segmentIds.length) {
        const segment = this.s.segments[incident.effects[0].segmentIds[0]];
        raw = [segment.fromNodeId, segment.toNodeId];
      }
      for (const id of raw) {
        const busStop = this.nearestBusStop(id);
        if (busStop && stopIds[stopIds.length - 1] !== busStop) stopIds.push(busStop);
      }
    }
    if (stopIds.length < 2) return null;
    const legs = this.buildPath(stopIds, busTraversable);
    if (!legs) return null;
    this.s.counters.tempLine += 1;
    const lineNumber = incident.scenarioType === "TAURON_ARENA_CONCERT" ? "718" : incident.scenarioType === "MOGILSKIE_POWER_FAILURE" ? "708" : "704";
    const vehicles = incident.scenarioType === "TAURON_ARENA_CONCERT" ? 3 : 2;
    const minutes = legs.path.reduce((sum, id) => sum + travelMinutes(this.s.segments[id]), 0);
    return {
      lineNumber,
      vehicles,
      minutes,
      polyline: this.pathCoordinates(legs.path),
      command: {
        type: "CREATE_TEMP_LINE" as DispatchCommandType,
        description: `Linia ${lineNumber} „Za Tramwaj”: ${this.s.stops[stopIds[0]].name} → ${this.s.stops[stopIds[stopIds.length - 1]].name}, ${vehicles} autobusy co 6 min`,
        estimatedCostPln: 14_000 * vehicles,
        payload: { lineNumber, stopIds, frequencyMinutes: 6, vehicles },
        undo: null,
      },
    };
  }

  private nearestBusStop(stopId: string): string | null {
    const hasBusLink = (id: string) => this.graph.outgoingOf(id).some(busTraversable);
    if (hasBusLink(stopId)) return stopId;
    const origin = this.s.stops[stopId];
    if (!origin) return null;
    let best: string | null = null;
    let bestDistance = 0.35;
    for (const stop of Object.values(this.s.stops)) {
      if (stop.depot) continue;
      const distance = haversineKm(origin.lat, origin.lng, stop.lat, stop.lng);
      if (distance < bestDistance && hasBusLink(stop.id)) {
        best = stop.id;
        bestDistance = distance;
      }
    }
    return best;
  }

  private buildPath(stopIds: string[], predicate: SegmentPredicate) {
    const path: string[] = [];
    const legMinutes: number[] = [];
    for (let i = 0; i + 1 < stopIds.length; i++) {
      if (stopIds[i] === stopIds[i + 1]) continue;
      const leg = this.graph.findShortestPath([stopIds[i]], [stopIds[i + 1]], predicate, 120);
      if (!leg || leg.length === 0) return null;
      path.push(...leg.map((s) => s.id));
      legMinutes.push(Math.max(1, Math.round(leg.reduce((sum, s) => sum + travelMinutes(s), 0))));
    }
    return { path, legMinutes };
  }

  private executeCommand(command: SimCommand, recommendation: SimRecommendation) {
    switch (command.type) {
      case "REROUTE_LINE": {
        const changes = (command.payload.routes as { routeId: string; newPath: string[] }[] | undefined) ?? [];
        if (changes.length === 0) {
          const routeId = command.payload.routeId as string;
          const lajkonik = Object.values(this.s.vehicles).find((v) => v.routeId === routeId && v.modelCode === "LAJKONIK");
          if (lajkonik) lajkonik.autonomousKm = 3;
          command.undo = {};
          return;
        }
        const previous: { routeId: string; oldPath: string[] }[] = [];
        for (const change of changes) {
          const route = this.s.routes[change.routeId];
          if (!route) continue;
          previous.push({ routeId: route.id, oldPath: [...route.path] });
          this.replaceRoutePath(route, change.newPath);
        }
        if (previous.length === 0) throw new ApiError(409, "Linie z rekomendacji już nie istnieją.");
        command.undo = { previous };
        return;
      }
      case "CREATE_TEMP_LINE": {
        const { lineNumber, stopIds, frequencyMinutes, vehicles } = command.payload as {
          lineNumber: string;
          stopIds: string[];
          frequencyMinutes: number;
          vehicles: number;
        };
        const legs = this.buildPath(stopIds, busTraversable);
        if (!legs) throw new ApiError(422, "Brak przejezdnego połączenia w sieci!");
        const route: SimRoute = {
          id: randomUUID(),
          lineNumber,
          routeType: "TEMPORARY_REPLACEMENT",
          frequencyMinutes,
          temporary: true,
          headsign: this.s.stops[stopIds[stopIds.length - 1]].name,
          stopIds,
          legMinutes: legs.legMinutes,
          path: legs.path,
          custom: true,
          pairRouteId: null,
        };
        this.s.routes[route.id] = route;
        const dispatched = this.dispatchReserves(route, vehicles, ["ELECTRIC_BUS", "DIESEL_BUS"]);
        if (dispatched.length === 0) {
          delete this.s.routes[route.id];
          throw new ApiError(409, "Brak wolnych autobusów lub kierowców w rezerwie — kup pojazd albo zrekrutuj kierowcę.");
        }
        this.rebuildRouteCaches();
        this.refreshServedStops();
        command.undo = { routeId: route.id, vehicleIds: dispatched.map((v) => v.id) };
        recommendation.previewPolyline = this.pathCoordinates(route.path);
        return;
      }
      case "SWAP_FATIGUED_DRIVER": {
        const vehicle = this.s.vehicles[command.payload.vehicleId as string];
        const tired = this.s.drivers[command.payload.tiredDriverId as string];
        if (!vehicle || !tired) throw new ApiError(409, "Pojazd lub kierowca nie jest już dostępny.");
        const fresh = this.freshDriverFor(vehicle);
        if (!fresh) throw new ApiError(409, "Brak wypoczętego kierowcy z odpowiednimi uprawnieniami — zrekrutuj nowego w zakładce Kadry.");
        command.undo = { tiredState: tired.state, tiredBreak: tired.breakRemaining, freshId: fresh.id };
        this.swapDrivers(vehicle, tired, fresh);
        return;
      }
      case "HOLD_VEHICLE_FOR_TACT": {
        const vehicle = this.s.vehicles[command.payload.vehicleId as string];
        if (!vehicle) throw new ApiError(409, "Pojazd nie jest już na trasie.");
        vehicle.holdSeconds = Number(command.payload.seconds ?? 90);
        command.undo = {};
        return;
      }
    }
  }

  private undoCommand(command: SimCommand) {
    if (!command.undo) return;
    switch (command.type) {
      case "REROUTE_LINE": {
        for (const entry of (command.undo.previous as { routeId: string; oldPath: string[] }[] | undefined) ?? []) {
          const route = this.s.routes[entry.routeId];
          if (route) this.replaceRoutePath(route, entry.oldPath);
        }
        break;
      }
      case "CREATE_TEMP_LINE": {
        const routeId = command.undo.routeId as string;
        for (const vehicleId of (command.undo.vehicleIds as string[]) ?? []) {
          const vehicle = this.s.vehicles[vehicleId];
          if (vehicle) this.returnToDepot(vehicle);
        }
        delete this.s.routes[routeId];
        this.rebuildRouteCaches();
        this.refreshServedStops();
        break;
      }
      case "SWAP_FATIGUED_DRIVER": {
        const vehicle = this.s.vehicles[command.payload.vehicleId as string];
        const tired = this.s.drivers[command.payload.tiredDriverId as string];
        const fresh = this.s.drivers[command.undo.freshId as string];
        if (vehicle && tired && fresh) {
          fresh.vehicleId = null;
          fresh.state = "RESTING";
          tired.vehicleId = vehicle.id;
          tired.state = (command.undo.tiredState as DriverState) ?? "ON_DUTY_DRIVING";
          tired.breakRemaining = Number(command.undo.tiredBreak ?? 0);
          vehicle.driverId = tired.id;
        }
        break;
      }
      case "HOLD_VEHICLE_FOR_TACT": {
        const vehicle = this.s.vehicles[command.payload.vehicleId as string];
        if (vehicle) vehicle.holdSeconds = 0;
        break;
      }
    }
    command.undo = null;
  }

  private replaceRoutePath(route: SimRoute, newPath: string[]) {
    const vehicles = Object.values(this.s.vehicles).filter((v) => v.routeId === route.id);
    const currentIds = vehicles.map((v) => route.path[v.pathIndex]);
    const firstChanged = route.path.findIndex((id, index) => newPath[index] !== id);
    route.path = newPath;
    vehicles.forEach((vehicle, index) => {
      const currentId = currentIds[index];
      const found = newPath.indexOf(currentId);
      if (found >= 0) {
        vehicle.pathIndex = found;
      } else {
        vehicle.pathIndex = Math.max(0, Math.min(newPath.length - 1, firstChanged));
        vehicle.progress = 0;
      }
      this.updateVehiclePosition(vehicle);
    });
  }

  private dispatchReserves(route: SimRoute, count: number, categories: VehicleCategory[], only?: SimVehicle[]) {
    const reserves = (only ?? Object.values(this.s.vehicles))
      .filter((v) => v.state === "IN_DEPOT_RESERVE" && categories.includes(v.category))
      .sort((a, b) => {
        const order = (v: SimVehicle) => categories.indexOf(v.category) * 1000 - v.energy;
        return order(a) - order(b);
      });
    const dispatched: SimVehicle[] = [];
    const usedDrivers: string[] = [];
    for (const vehicle of reserves) {
      if (dispatched.length >= count) break;
      const driver = this.freshDriverFor(vehicle, usedDrivers);
      if (!driver) continue;
      usedDrivers.push(driver.id);
      driver.vehicleId = vehicle.id;
      driver.state = "ON_DUTY_DRIVING";
      vehicle.driverId = driver.id;
      vehicle.delayMinutes = 0;
      this.placeOnRoute(vehicle, route, dispatched.length / Math.max(1, count));
      vehicle.progress = 0;
      this.updateVehiclePosition(vehicle);
      dispatched.push(vehicle);
    }
    return dispatched;
  }

  private returnToDepot(vehicle: SimVehicle) {
    const driver = vehicle.driverId ? this.s.drivers[vehicle.driverId] : null;
    if (driver) {
      driver.vehicleId = null;
      if (driver.state === "ON_DUTY_DRIVING" || driver.state === "OVERTIME") driver.state = "RESTING";
    }
    const depot = this.s.stops[vehicle.depotId];
    vehicle.driverId = null;
    vehicle.routeId = null;
    vehicle.state = "IN_DEPOT_RESERVE";
    vehicle.passengers = 0;
    vehicle.delayMinutes = 0;
    vehicle.holdSeconds = 0;
    vehicle.lat = depot.lat;
    vehicle.lng = depot.lng;
  }

  private swapDrivers(vehicle: SimVehicle, tired: SimDriver, fresh: SimDriver) {
    tired.vehicleId = null;
    tired.state = "ON_MANDATORY_BREAK";
    tired.breakRemaining = 45;
    fresh.vehicleId = vehicle.id;
    fresh.state = "ON_DUTY_DRIVING";
    vehicle.driverId = fresh.id;
  }

  private resolveIncidentInternal(incident: SimIncident, reason: string) {
    if (!incident.active) return;
    for (const effect of incident.effects) this.revertEffect(effect);
    incident.active = false;
    incident.remainingTicks = 0;
    for (const recommendation of this.s.recommendations) {
      if (recommendation.incidentId === incident.id && recommendation.status === "PENDING") {
        recommendation.status = "REJECTED";
        recommendation.resolvedAtClock = formatClock(this.s.clockSeconds);
        this.publish("/topic/recommendations", this.recommendationDTO(recommendation));
      }
    }
    this.emit("INCIDENT_RESOLVED", `${reason}: ${incident.title}. Ruch wraca do normy.`, "success");
  }

  telemetry(): TelemetrySnapshotDTO {
    const vehicles = Object.values(this.s.vehicles).map((v) => this.vehicleDTO(v));
    const drivers = Object.values(this.s.drivers);
    const segmentStatuses = Object.values(this.s.segments)
      .filter(
        (s) =>
          s.blocked ||
          (!s.hasPowerSupply && s.type === "TRAM_TRACK") ||
          s.congestionFactor > s.baseCongestion + 0.3,
      )
      .map((s) => ({ id: s.id, blocked: s.blocked, hasPowerSupply: s.hasPowerSupply, congestionFactor: round(s.congestionFactor, 2) }));
    const inService = vehicles.filter((v) => v.state !== "IN_DEPOT_RESERVE");
    return {
      tick: this.s.tick,
      simulatedClock: formatClock(this.s.clockSeconds, true),
      speed: this.s.speed,
      budget: {
        balancePln: round(this.s.budget, 2),
        hourlyBalancePln: round(this.s.netByMinute.reduce((sum, entry) => sum + entry.net, 0), 0),
      },
      rating: {
        overallScore: round(this.s.score, 1),
        citySatisfaction: round(this.citySatisfaction(), 1),
        rank: this.s.rank,
        experiencePoints: Math.round(this.s.xp),
        hourlySubsidyPln: round(this.s.score * 450, 0),
      },
      vehicles,
      districts: this.districtDTOs(),
      activeIncidents: Object.values(this.s.incidents)
        .filter((i) => i.active)
        .map((i) => this.incidentDTO(i)),
      segmentStatuses,
      totals: {
        passengersOnBoard: inService.reduce((sum, v) => sum + v.passengers, 0),
        waitingPassengers: Math.round(this.servedStops.reduce((sum, id) => sum + (this.s.stops[id]?.waiting ?? 0), 0)),
        vehiclesInService: inService.length,
        vehiclesTotal: vehicles.length,
        driversOnDuty: drivers.filter((d) => d.state === "ON_DUTY_DRIVING" || d.state === "OVERTIME").length,
        driversTotal: drivers.length,
      },
    };
  }

  private vehicleDTO(v: SimVehicle): VehicleTelemetryDTO {
    const model = this.models.get(v.modelCode)!;
    const route = v.routeId ? this.s.routes[v.routeId] : null;
    return {
      id: v.id,
      sideNumber: v.sideNumber,
      modelCode: v.modelCode,
      modelName: model.modelName,
      category: v.category,
      position: { lat: round(v.lat, 6), lng: round(v.lng, 6) },
      headingDeg: v.heading,
      state: v.state,
      stateColorHex: STATE_COLORS[v.state],
      routeId: v.routeId,
      lineNumber: route?.lineNumber ?? null,
      driverId: v.driverId,
      passengers: v.passengers,
      capacity: v.capacity,
      energyPercent: round(v.energy, 1),
      delayMinutes: round(v.delayMinutes, 1),
    };
  }

  private districtDTOs(): DistrictDTO[] {
    return this.seed.districts.map((d) => ({
      id: d.id,
      name: d.name,
      populationWeight: d.populationWeight,
      satisfactionScore: round(this.s.satisfaction[d.id] ?? 75, 1),
      weights: {
        punctualityWeight: d.punctualityWeight,
        ecoFleetWeight: d.ecoFleetWeight,
        overcrowdingWeight: d.overcrowdingWeight,
        replacementSpeedWeight: d.replacementSpeedWeight,
      },
    }));
  }

  private incidentDTO(i: SimIncident): IncidentDTO {
    return {
      id: i.id,
      title: i.title,
      description: i.description,
      scenarioType: i.scenarioType,
      severity: i.severity,
      epicenter: i.epicenter,
      remainingTicks: i.remainingTicks,
      totalTicks: i.totalTicks,
      active: i.active,
      effects: i.effects.map((e) => ({ type: e.type, description: e.description })),
      affectedSegmentIds: [...new Set(i.effects.flatMap((e) => e.segmentIds))],
      affectedStopIds: [...new Set(i.effects.flatMap((e) => e.stopIds))],
    };
  }

  private stopDTO(stop: SimStop): StopNodeDTO {
    return {
      id: stop.id,
      name: stop.name,
      districtId: stop.districtId,
      coordinates: { lat: stop.lat, lng: stop.lng },
      waitingPassengers: Math.round(stop.waiting),
      terminalLoop: stop.terminalLoop,
      pantographCharger: stop.pantographCharger,
      depot: stop.depot,
      depotCapacity: stop.depotCapacity,
      customBuilt: stop.customBuilt,
      constructionCost: stop.constructionCost,
    };
  }

  topology(): NetworkTopologyDTO {
    return {
      districts: this.districtDTOs(),
      stops: Object.values(this.s.stops).map((s) => this.stopDTO(s)),
      segments: Object.values(this.s.segments).map((s) => ({
        id: s.id,
        fromNodeId: s.fromNodeId,
        toNodeId: s.toNodeId,
        type: s.type,
        lengthKm: s.lengthKm,
        baseSpeedLimitKmh: s.baseSpeedKmh,
        congestionFactor: s.congestionFactor,
        blocked: s.blocked,
        hasPowerSupply: s.hasPowerSupply,
      })),
    };
  }

  routeSummaries(): RouteSummaryDTO[] {
    return Object.values(this.s.routes)
      .filter((r) => r.stopIds.length >= 2)
      .map((r) => ({
        id: r.id,
        lineNumber: r.lineNumber,
        routeType: r.routeType,
        frequencyMinutes: r.frequencyMinutes,
        temporary: r.temporary,
        headsign: r.headsign,
        firstStopName: this.s.stops[r.stopIds[0]]?.name ?? "?",
        lastStopName: this.s.stops[r.stopIds[r.stopIds.length - 1]]?.name ?? "?",
        stopCount: r.stopIds.length,
      }));
  }

  routePreview(routeId: string): RoutePreviewDTO {
    const route = this.s.routes[routeId];
    if (!route) throw new ApiError(404, "Nie znaleziono linii.");
    return this.previewOf(route);
  }

  private previewOf(route: SimRoute): RoutePreviewDTO {
    let distance = 0;
    let minutes = 0;
    const bottlenecks = new Set<string>();
    for (const id of route.path) {
      const segment = this.s.segments[id];
      if (!segment) continue;
      distance += segment.lengthKm;
      const segmentMinutes = travelMinutes(segment);
      minutes += Number.isFinite(segmentMinutes) ? segmentMinutes : 0;
      if (segment.blocked || segment.congestionFactor > 1.8 || (!segment.hasPowerSupply && segment.type === "TRAM_TRACK")) {
        bottlenecks.add(this.s.stops[segment.fromNodeId]?.name);
        bottlenecks.add(this.s.stops[segment.toNodeId]?.name);
      }
    }
    return {
      routeId: route.id,
      lineNumber: route.lineNumber,
      routeType: route.routeType,
      totalDistanceKm: round(distance, 2),
      estimatedTravelMinutes: round(minutes, 1),
      polyline: route.path.length > 0 ? this.pathCoordinates(route.path) : route.stopIds.map((id) => ({ lat: this.s.stops[id].lat, lng: this.s.stops[id].lng })),
      stopNames: route.stopIds.map((id) => this.s.stops[id]?.name ?? "?"),
      bottleneckStopNames: [...bottlenecks].filter(Boolean),
      stopLegMinutes: route.legMinutes,
    };
  }

  setSpeed(speed: SimulationSpeed) {
    if (!(speed in SPEED_MULTIPLIER)) throw new ApiError(400, `Nieznana prędkość: ${speed}`);
    this.s.speed = speed;
    this.publish("/topic/telemetry", this.telemetry());
    return { speed };
  }

  buildStop(request: BuildStopRequest): StopNodeDTO {
    const name = (request.name ?? "").trim();
    if (name.length < 2 || name.length > 60) throw new ApiError(400, "Nazwa przystanku musi mieć od 2 do 60 znaków.");
    const segment = this.s.segments[request.segmentId];
    if (!segment) throw new ApiError(404, "Nie znaleziono odcinka sieci.");
    const cost = request.pantographCharger ? STOP_WITH_CHARGER_COST : STOP_COST;
    if (this.s.budget < cost) throw new ApiError(409, `Brak środków: budowa kosztuje ${formatPln(cost)}.`);
    const from = this.s.stops[segment.fromNodeId];
    const to = this.s.stops[segment.toNodeId];
    let ratio = 0.5;
    if (request.coordinates) {
      const dx = to.lng - from.lng;
      const dy = to.lat - from.lat;
      const lengthSquared = dx * dx + dy * dy;
      if (lengthSquared > 0) {
        ratio = ((request.coordinates.lng - from.lng) * dx + (request.coordinates.lat - from.lat) * dy) / lengthSquared;
      }
    }
    ratio = clamp(ratio, 0.15, 0.85);
    const stop: SimStop = {
      id: randomUUID(),
      name,
      districtId: (ratio < 0.5 ? from : to).districtId,
      lat: from.lat + (to.lat - from.lat) * ratio,
      lng: from.lng + (to.lng - from.lng) * ratio,
      terminalLoop: Boolean(request.terminalLoop),
      pantographCharger: Boolean(request.pantographCharger),
      depot: false,
      depotCapacity: 0,
      customBuilt: true,
      constructionCost: cost,
      waiting: 0,
    };
    this.spend(cost, `Budowa przystanku: ${name}`);
    this.s.stops[stop.id] = stop;
    const toSplit = [
      ...this.graph.segmentsBetween(segment.fromNodeId, segment.toNodeId),
      ...this.graph.segmentsBetween(segment.toNodeId, segment.fromNodeId),
    ];
    for (const old of toSplit) {
      const forward = old.fromNodeId === segment.fromNodeId;
      const splitRatio = forward ? ratio : 1 - ratio;
      const first: SimSegment = { ...(old as SimSegment), id: randomUUID(), toNodeId: stop.id, lengthKm: round(old.lengthKm * splitRatio, 3) };
      const second: SimSegment = { ...(old as SimSegment), id: randomUUID(), fromNodeId: stop.id, lengthKm: round(old.lengthKm * (1 - splitRatio), 3) };
      delete this.s.segments[old.id];
      this.s.segments[first.id] = first;
      this.s.segments[second.id] = second;
      for (const route of Object.values(this.s.routes)) {
        const index = route.path.indexOf(old.id);
        if (index < 0) continue;
        route.path.splice(index, 1, first.id, second.id);
        const stopIndex = route.stopIds.findIndex((id, i) => id === old.fromNodeId && route.stopIds[i + 1] === old.toNodeId);
        if (stopIndex >= 0) {
          route.stopIds.splice(stopIndex + 1, 0, stop.id);
          const leg = route.legMinutes[stopIndex] ?? 2;
          route.legMinutes.splice(stopIndex, 1, Math.max(1, Math.round(leg * splitRatio)), Math.max(1, Math.round(leg * (1 - splitRatio))));
        }
        for (const vehicle of Object.values(this.s.vehicles)) {
          if (vehicle.routeId !== route.id) continue;
          if (vehicle.pathIndex > index) vehicle.pathIndex += 1;
          else if (vehicle.pathIndex === index) {
            if (vehicle.progress <= splitRatio) vehicle.progress = vehicle.progress / Math.max(0.01, splitRatio);
            else {
              vehicle.pathIndex += 1;
              vehicle.progress = (vehicle.progress - splitRatio) / Math.max(0.01, 1 - splitRatio);
            }
          }
        }
      }
    }
    this.graph.rebuild();
    this.rebuildRouteCaches();
    this.refreshServedStops();
    const district = this.districts.get(stop.districtId);
    const delta = this.applyEventImpact(stop.districtId, "STOP_BUILT", 2.5);
    if (district) this.pushComment(district.name, eventComment("STOP_BUILT", true, district.name, this.random), Math.round(delta * 2), "POSITIVE");
    this.s.xp += 25;
    this.emit("STOP_BUILT", `Zbudowano przystanek „${name}” za ${formatPln(cost)}.`, "success");
    return this.stopDTO(stop);
  }

  createRoute(request: CreateRouteRequest): RoutePreviewDTO {
    const lineNumber = (request.lineNumber ?? "").trim().toUpperCase();
    if (!/^[0-9A-Z]{1,4}$/.test(lineNumber)) throw new ApiError(400, "Numer linii: 1–4 znaki (cyfry lub litery).");
    const stopIds = (request.stopIds ?? []).filter((id, index, list) => list[index - 1] !== id);
    if (stopIds.length < 2) throw new ApiError(400, "Linia musi mieć co najmniej 2 przystanki.");
    for (const id of stopIds) if (!this.s.stops[id]) throw new ApiError(404, "Jeden z przystanków nie istnieje.");
    const frequency = Math.round(request.frequencyMinutes ?? 10);
    if (frequency < 2 || frequency > 60) throw new ApiError(400, "Częstotliwość: od 2 do 60 minut.");
    const tram = request.routeType === "PERMANENT_TRAM";
    const legs = this.buildPath(stopIds, tram ? tramTraversable : busTraversable);
    if (!legs) {
      throw new ApiError(422, "Brak przejezdnego połączenia w sieci! Dla tramwaju potrzebne jest torowisko z zasilaniem, dla autobusu — droga.");
    }
    const route: SimRoute = {
      id: randomUUID(),
      lineNumber,
      routeType: request.routeType,
      frequencyMinutes: frequency,
      temporary: request.routeType === "TEMPORARY_REPLACEMENT",
      headsign: this.s.stops[stopIds[stopIds.length - 1]].name,
      stopIds,
      legMinutes: legs.legMinutes,
      path: legs.path,
      custom: true,
      pairRouteId: null,
    };
    this.s.routes[route.id] = route;
    this.rebuildRouteCaches();
    const dispatched = this.dispatchReserves(route, 2, tram ? ["TRAM"] : ["ELECTRIC_BUS", "DIESEL_BUS"]);
    this.refreshServedStops();
    const districts = new Set(stopIds.map((id) => this.s.stops[id].districtId));
    if (route.temporary) {
      for (const districtId of districts) this.applyEventImpact(districtId, "TEMP_LINE_LAUNCHED", 1.5);
      const first = this.districts.get(this.s.stops[stopIds[0]].districtId);
      if (first) this.pushComment(first.name, eventComment("TEMP_LINE_LAUNCHED", true, first.name, this.random), 6, "POSITIVE");
    }
    this.s.xp += 30;
    this.emit(
      "ROUTE_CREATED",
      `Utworzono linię ${lineNumber} (${stopIds.length} przystanków). ${dispatched.length > 0 ? `Wyjechało ${dispatched.length} pojazdów z rezerwy.` : "Brak wolnych pojazdów w rezerwie."}`,
      "success",
    );
    return this.previewOf(route);
  }

  vehicleModels(): VehicleModelDTO[] {
    return this.seed.models.map((m) => ({
      code: m.code,
      modelName: m.modelName,
      category: m.category,
      maxCapacity: m.maxCapacity,
      purchasePrice: m.purchasePrice,
      costPerKm: m.costPerKm,
      ecoScore: m.ecoScore,
      hasAutonomousBattery: m.hasAutonomousBattery,
      batteryCapacityKwh: m.batteryCapacityKwh,
      fuelTankCapacityLiters: m.fuelTankCapacityLiters,
    }));
  }

  depots(): DepotDTO[] {
    return this.depotStops().map((depot) => ({
      id: depot.id,
      name: depot.name,
      coordinates: { lat: depot.lat, lng: depot.lng },
      maxFleetCapacity: depot.depotCapacity,
      parkedVehicles:
        Object.values(this.s.vehicles).filter((v) => v.depotId === depot.id).length +
        Math.round(depot.depotCapacity * 0.55),
    }));
  }

  transactions(): BudgetTransactionDTO[] {
    return this.s.transactions.slice(0, 40);
  }

  purchase(request: PurchaseVehicleRequest): VehicleTelemetryDTO {
    const model = this.models.get(request.modelCode);
    if (!model) throw new ApiError(404, `Nieznany model: ${request.modelCode}`);
    const depot = this.depots().find((d) => d.id === request.depotId);
    if (!depot) throw new ApiError(400, "Wybierz zajezdnię, do której trafi pojazd.");
    if (depot.parkedVehicles >= depot.maxFleetCapacity) throw new ApiError(409, `Zajezdnia ${depot.name} jest pełna.`);
    if (model.category === "TRAM" && !depot.name.includes("Podgórze") && !depot.name.includes("Nowa Huta")) {
      throw new ApiError(409, "Tramwaje stacjonują tylko w zajezdniach z torowiskiem: Podgórze lub Nowa Huta.");
    }
    this.spend(model.purchasePrice, `Zakup: ${model.modelName}`);
    const vehicle = this.createVehicle(model.code, depot.id);
    const lines =
      model.category === "TRAM"
        ? ["50", "52", "18", "4"]
        : ["179", "152", "164", "502"];
    const candidates = lines
      .flatMap((line) => this.routesForLine(line, model.category === "TRAM" ? "PERMANENT_TRAM" : "PERMANENT_BUS").slice(0, 1))
      .sort(
        (a, b) =>
          (this.s.linePerformance[b.lineNumber]?.leftBehind ?? 0) - (this.s.linePerformance[a.lineNumber]?.leftBehind ?? 0),
      );
    let dispatchedTo: string | null = null;
    if (candidates[0]) {
      const dispatched = this.dispatchReserves(candidates[0], 1, [model.category], [vehicle]);
      if (dispatched.length > 0) dispatchedTo = candidates[0].lineNumber;
    }
    this.refreshServedStops();
    const center = [...this.districts.values()].find((d) => d.name.startsWith("I "));
    const depotDistrict = this.s.stops[depot.id].districtId;
    if (model.category === "DIESEL_BUS") {
      if (center) {
        const delta = this.applyEventImpact(center.id, "DIESEL_IN_CENTER", -1.2);
        this.pushComment(center.name, eventComment("DIESEL_IN_CENTER", false, center.name, this.random), Math.round(delta * 3), "ANGRY");
      }
    } else {
      for (const id of new Set([depotDistrict, center?.id].filter(Boolean) as string[])) this.applyEventImpact(id, "ECO_VEHICLE_DEPLOYED", 1.4);
      const district = this.districts.get(depotDistrict);
      if (district) this.pushComment(district.name, eventComment("ECO_VEHICLE_DEPLOYED", true, district.name, this.random), 5, "POSITIVE");
    }
    this.s.xp += 20;
    this.emit(
      "VEHICLE_PURCHASED",
      `Kupiono ${model.modelName} (${vehicle.sideNumber}) za ${formatPln(model.purchasePrice)}. ${dispatchedTo ? `Wyjeżdża na linię ${dispatchedTo}.` : `Czeka w rezerwie: ${depot.name}.`}`,
      "success",
    );
    return this.vehicleDTO(vehicle);
  }

  drivers(): DriverCardDTO[] {
    return Object.values(this.s.drivers).map((d) => this.driverDTO(d));
  }

  private driverDTO(d: SimDriver): DriverCardDTO {
    const trait = this.trait(d);
    const vehicle = d.vehicleId ? this.s.vehicles[d.vehicleId] : null;
    const route = vehicle?.routeId ? this.s.routes[vehicle.routeId] : null;
    return {
      id: d.id,
      employeeCode: d.employeeCode,
      firstName: d.firstName,
      lastName: d.lastName,
      age: d.age,
      avatarSeed: d.avatarSeed,
      hourlyWagePln: d.hourlyWagePln,
      licenses: d.licenses,
      traitCode: trait.code,
      traitName: trait.name,
      traitDescription: trait.description,
      continuousDrivingMinutes: Math.round(d.continuous),
      totalShiftMinutesToday: Math.round(d.shift),
      mandatoryBreakRemainingMinutes: Math.round(d.breakRemaining),
      maxContinuousMinutes: MAX_CONTINUOUS,
      standardShiftMinutes: STANDARD_SHIFT,
      maxOvertimeMinutes: MAX_OVERTIME,
      fatigueLevel: Math.round(d.fatigue),
      stressLevel: Math.round(d.stress),
      currentState: d.state,
      assignedVehicleId: d.vehicleId,
      assignedVehicleSideNumber: vehicle?.sideNumber ?? null,
      assignedLineNumber: route?.lineNumber ?? null,
      approachingLimit: d.continuous >= 250 || d.shift >= 460,
      requiresImmediateBreak: d.continuous >= MAX_CONTINUOUS,
      inOvertime: d.shift > STANDARD_SHIFT && d.shift <= STANDARD_SHIFT + MAX_OVERTIME,
    };
  }

  recruit(): DriverCardDTO {
    this.spend(RECRUITMENT_COST, "Rekrutacja i szkolenie kierowcy");
    const driver = this.generateDriver();
    this.emit(
      "DRIVER_RECRUITED",
      `Zatrudniono: ${driver.firstName} ${driver.lastName} (${driver.employeeCode}) — ${this.trait(driver).name}.`,
      "success",
    );
    return this.driverDTO(driver);
  }

  private requireDriver(id: string) {
    const driver = this.s.drivers[id];
    if (!driver) throw new ApiError(404, "Nie znaleziono kierowcy.");
    return driver;
  }

  sendOnBreak(id: string): DriverCardDTO {
    const driver = this.requireDriver(id);
    if (driver.state === "ON_MANDATORY_BREAK") throw new ApiError(409, "Kierowca już jest na przerwie.");
    driver.state = "ON_MANDATORY_BREAK";
    driver.breakRemaining = 15;
    this.emit("DRIVER_ON_BREAK", `${driver.firstName} ${driver.lastName} — przerwa 15 min.`, "info");
    return this.driverDTO(driver);
  }

  swapOnRoute(id: string): DriverCardDTO {
    const driver = this.requireDriver(id);
    const vehicle = driver.vehicleId ? this.s.vehicles[driver.vehicleId] : null;
    if (!vehicle) throw new ApiError(409, "Ten kierowca nie prowadzi teraz pojazdu.");
    const fresh = this.freshDriverFor(vehicle);
    if (!fresh) throw new ApiError(409, "Brak wypoczętego zmiennika z odpowiednimi uprawnieniami.");
    this.swapDrivers(vehicle, driver, fresh);
    this.emit("DRIVER_ON_BREAK", `${fresh.firstName} ${fresh.lastName} przejmuje ${vehicle.sideNumber}.`, "success");
    return this.driverDTO(fresh);
  }

  dismiss(id: string) {
    const driver = this.requireDriver(id);
    if (driver.vehicleId) {
      const vehicle = this.s.vehicles[driver.vehicleId];
      const fresh = vehicle ? this.freshDriverFor(vehicle) : undefined;
      if (!fresh || !vehicle) throw new ApiError(409, "Kierowca prowadzi pojazd, a w rezerwie nie ma zmiennika. Najpierw zrekrutuj kogoś.");
      this.swapDrivers(vehicle, driver, fresh);
    }
    delete this.s.drivers[id];
    this.emit("DRIVER_DISMISSED", `Zwolniono: ${driver.firstName} ${driver.lastName} (${driver.employeeCode}).`, "warning");
    return { id };
  }

  private scenarioEpicenters = new Map<ScenarioType, Coordinates>();

  scenarios(): ScenarioDTO[] {
    return SCENARIOS.map((s) => {
      let epicenter = this.scenarioEpicenters.get(s.type);
      if (!epicenter) {
        try {
          epicenter = this.buildScenario(s.type).epicenter;
        } catch {
          epicenter = { lat: 50.0647, lng: 19.945 };
        }
        this.scenarioEpicenters.set(s.type, epicenter);
      }
      return { ...s, epicenter };
    });
  }

  triggerScenario(type: ScenarioType): IncidentDTO {
    if (!SCENARIOS.some((s) => s.type === type)) throw new ApiError(404, `Nieznany scenariusz: ${type}`);
    const existing = Object.values(this.s.incidents).find((i) => i.active && i.scenarioType === type);
    if (existing) throw new ApiError(409, `Scenariusz „${existing.title}” już trwa.`);
    const incident = this.buildScenario(type);
    for (const effect of incident.effects) this.applyEffect(effect);
    incident.active = true;
    this.s.incidents[incident.id] = incident;
    this.emit("INCIDENT_STARTED", `${incident.title}: ${incident.description}`, "danger");
    const affectedDistrictIds = new Set<string>();
    for (const id of incident.effects.flatMap((e) => e.segmentIds)) {
      const segment = this.s.segments[id];
      if (segment) affectedDistrictIds.add(this.s.stops[segment.fromNodeId].districtId);
    }
    for (const id of incident.effects.flatMap((e) => e.stopIds)) affectedDistrictIds.add(this.s.stops[id].districtId);
    const firstDistrict = this.districts.get([...affectedDistrictIds][0] ?? "");
    if (firstDistrict) {
      const type: DispatchEventType = incident.scenarioType === "TAURON_ARENA_CONCERT" ? "OVERCROWDING" : "DELAY_OCCURRED";
      const delta = this.applyEventImpact(firstDistrict.id, type, -2);
      this.pushComment(firstDistrict.name, eventComment(type, false, firstDistrict.name, this.random), Math.round(delta * 2), "ANGRY");
    }
    this.schedule(4, () => this.generateIncidentRecommendations(incident));
    return this.incidentDTO(incident);
  }

  resolveIncident(id: string) {
    const incident = this.s.incidents[id];
    if (!incident) throw new ApiError(404, "Nie znaleziono zdarzenia.");
    this.resolveIncidentInternal(incident, "Zdarzenie zakończone przez dyspozytora");
    return this.incidentDTO(incident);
  }

  recommendations(): DispatchRecommendationDTO[] {
    return this.s.recommendations.map((r) => this.recommendationDTO(r));
  }

  private requireRecommendation(id: string) {
    const recommendation = this.s.recommendations.find((r) => r.id === id);
    if (!recommendation) throw new ApiError(404, "Nie znaleziono rekomendacji.");
    return recommendation;
  }

  approve(id: string): DispatchRecommendationDTO {
    const recommendation = this.requireRecommendation(id);
    if (recommendation.status !== "PENDING") throw new ApiError(409, "Ta rekomendacja została już rozpatrzona.");
    if (this.s.budget < recommendation.totalCost) {
      throw new ApiError(409, `Brak środków: plan kosztuje ${formatPln(recommendation.totalCost)}.`);
    }
    const executed: SimCommand[] = [];
    try {
      for (const command of recommendation.commands) {
        this.executeCommand(command, recommendation);
        executed.push(command);
      }
    } catch (error) {
      for (const command of executed.reverse()) this.undoCommand(command);
      throw error;
    }
    if (recommendation.totalCost > 0) this.spend(recommendation.totalCost, `Plan asystenta: ${recommendation.title}`);
    recommendation.status = "APPROVED";
    recommendation.resolvedAtClock = formatClock(this.s.clockSeconds);
    this.s.history.push(recommendation.id);
    let bestComment: { district: SeedDistrict; delta: number; type: DispatchEventType } | null = null;
    for (const impact of recommendation.impacts) {
      const delta = this.applyEventImpact(impact.districtId, impact.type, impact.baseDelta);
      const district = this.districts.get(impact.districtId);
      if (district && (!bestComment || delta > bestComment.delta)) bestComment = { district, delta, type: impact.type };
    }
    if (bestComment) {
      const type: DispatchEventType = bestComment.type === "DELAY_OCCURRED" ? "TEMP_LINE_LAUNCHED" : bestComment.type;
      this.pushComment(
        bestComment.district.name,
        eventComment(type, true, bestComment.district.name, this.random),
        Math.max(2, Math.round(bestComment.delta * 2)),
        "POSITIVE",
      );
    }
    for (const sibling of this.s.recommendations) {
      if (sibling.id !== recommendation.id && sibling.status === "PENDING" && recommendation.incidentId && sibling.incidentId === recommendation.incidentId) {
        sibling.status = "REJECTED";
        sibling.resolvedAtClock = formatClock(this.s.clockSeconds);
        this.publish("/topic/recommendations", this.recommendationDTO(sibling));
      }
    }
    this.s.xp += 40;
    this.publish("/topic/recommendations", this.recommendationDTO(recommendation));
    this.emit("RECOMMENDATION_APPROVED", `Zatwierdzono: ${recommendation.title}`, "success");
    return this.recommendationDTO(recommendation);
  }

  reject(id: string): DispatchRecommendationDTO {
    const recommendation = this.requireRecommendation(id);
    if (recommendation.status !== "PENDING") throw new ApiError(409, "Ta rekomendacja została już rozpatrzona.");
    recommendation.status = "REJECTED";
    recommendation.resolvedAtClock = formatClock(this.s.clockSeconds);
    this.publish("/topic/recommendations", this.recommendationDTO(recommendation));
    this.emit("RECOMMENDATION_REJECTED", `Odrzucono: ${recommendation.title}`, "info");
    return this.recommendationDTO(recommendation);
  }

  undo(id: string): DispatchRecommendationDTO {
    const recommendation = this.requireRecommendation(id);
    if (recommendation.status !== "APPROVED") throw new ApiError(409, "Cofnąć można tylko zatwierdzoną decyzję.");
    for (const command of [...recommendation.commands].reverse()) this.undoCommand(command);
    recommendation.status = "ROLLED_BACK";
    recommendation.resolvedAtClock = formatClock(this.s.clockSeconds);
    this.s.history = this.s.history.filter((h) => h !== id);
    for (const impact of recommendation.impacts) this.applyEventImpact(impact.districtId, impact.type, -impact.baseDelta * 0.5);
    this.publish("/topic/recommendations", this.recommendationDTO(recommendation));
    this.emit("RECOMMENDATION_ROLLED_BACK", `Cofnięto decyzję: ${recommendation.title}`, "warning");
    const incident = recommendation.incidentId ? this.s.incidents[recommendation.incidentId] : undefined;
    if (incident?.active) this.schedule(3, () => this.generateIncidentRecommendations(incident));
    return this.recommendationDTO(recommendation);
  }

  spotted(limit = 50): CitizenCommentDTO[] {
    return this.s.spotted.slice(0, limit);
  }

  listSaves(): SaveSlotDTO[] {
    return this.saves.map((s) => s.dto).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  save(saveName: string): SaveSlotDTO {
    const name = (saveName ?? "").trim();
    if (name.length < 1 || name.length > 120) throw new ApiError(400, "Nazwa zapisu: od 1 do 120 znaków.");
    this.saveCounter += 1;
    const dto: SaveSlotDTO = {
      id: this.saveCounter,
      saveName: name,
      createdAt: new Date().toISOString(),
      inGameClock: formatClock(this.s.clockSeconds),
      inGameTicks: this.s.tick,
      budgetPln: round(this.s.budget, 2),
      dispatcherScore: round(this.s.score, 1),
      dispatcherRank: this.s.rank,
    };
    this.saves.push({ dto, memento: structuredClone(this.s) });
    this.emit("GAME_SAVED", `Zapisano grę „${name}” (${dto.inGameClock}).`, "success");
    return dto;
  }

  load(id: number) {
    const slot = this.saves.find((s) => s.dto.id === id);
    if (!slot) throw new ApiError(404, "Nie znaleziono zapisu.");
    const speed = this.s.speed;
    this.s = structuredClone(slot.memento);
    this.s.speed = speed;
    this.graph = new CityGraph(this.s.stops, this.s.segments);
    this.rebuildRouteCaches();
    this.refreshServedStops();
    this.tasks = [];
    this.emit("GAME_LOADED", `Wczytano „${slot.dto.saveName}” — stan z ${slot.dto.inGameClock}.`, "success");
    this.publish("/topic/telemetry", this.telemetry());
    return slot.dto;
  }

  deleteSave(id: number) {
    const before = this.saves.length;
    this.saves = this.saves.filter((s) => s.dto.id !== id);
    if (this.saves.length === before) throw new ApiError(404, "Nie znaleziono zapisu.");
    return { id };
  }

  analytics(): AnalyticsBarsReportDTO {
    const current: FinancialBarItemDTO = {
      hourLabel: `${this.s.hour.hourLabel}*`,
      ticketRevenue: Math.round(this.s.hour.ticketRevenue),
      citySubsidy: Math.round(this.s.hour.citySubsidy),
      energyAndFuelCost: Math.round(this.s.hour.energyAndFuelCost),
      driverWagesAndOvertime: Math.round(this.s.hour.driverWagesAndOvertime),
    };
    const waitingByDistrict = new Map<string, { waiting: number; stops: number }>();
    for (const stopId of this.servedStops) {
      const stop = this.s.stops[stopId];
      const entry = waitingByDistrict.get(stop.districtId) ?? { waiting: 0, stops: 0 };
      entry.waiting += stop.waiting;
      entry.stops += 1;
      waitingByDistrict.set(stop.districtId, entry);
    }
    const districtBars = this.seed.districts
      .map((d) => {
        const entry = waitingByDistrict.get(d.id);
        const avgWaiting = entry && entry.stops > 0 ? entry.waiting / entry.stops : 0;
        return {
          districtName: shortDistrictName(d.name),
          satisfactionPercent: round(this.s.satisfaction[d.id] ?? 75, 1),
          avgWaitMinutes: round(clamp(2 + avgWaiting / 6, 1, 30), 1),
          ecoWeight: d.ecoFleetWeight,
          populationWeight: d.populationWeight,
        };
      })
      .sort((a, b) => b.populationWeight - a.populationWeight)
      .slice(0, 8)
      .map(({ populationWeight: _populationWeight, ...rest }) => rest);
    const linePerformanceBars = Object.entries(this.s.linePerformance)
      .sort((a, b) => b[1].carried - a[1].carried)
      .slice(0, 8)
      .map(([line, perf]) => ({
        lineNumber: `Linia ${line}`,
        passengersCarried: perf.carried,
        passengersLeftBehind: perf.leftBehind,
        punctualityPercent: round(perf.arrivals > 0 ? (perf.onTime / perf.arrivals) * 100 : 100, 1),
      }));
    const drivers = Object.values(this.s.drivers);
    const working = drivers.filter((d) => d.state === "ON_DUTY_DRIVING" || d.state === "OVERTIME");
    const driverWorkforceBars = [
      { categoryLabel: "W normie (<4h)", driverCount: working.filter((d) => d.continuous < 240 && d.state !== "OVERTIME").length },
      { categoryLabel: "Blisko przerwy (4–4,5h)", driverCount: working.filter((d) => d.continuous >= 240 && d.state !== "OVERTIME").length },
      { categoryLabel: "Na przerwie", driverCount: drivers.filter((d) => d.state === "ON_MANDATORY_BREAK").length },
      { categoryLabel: "Nadgodziny (8–10h)", driverCount: drivers.filter((d) => d.state === "OVERTIME").length },
      { categoryLabel: "Odmowa / limit", driverCount: drivers.filter((d) => d.state === "REFUSED_TO_WORK").length },
    ];
    return {
      financialBars: [...this.s.hourlyHistory.slice(-7), current],
      districtBars,
      linePerformanceBars,
      driverWorkforceBars,
    };
  }

  sandboxSetClock(hhmm: string) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
    if (!match) throw new ApiError(400, "Podaj czas jako HH:MM, np. 07:30.");
    const target = Number(match[1]) * 3600 + Number(match[2]) * 60;
    this.s.clockSeconds = target;
    this.s.hour.hourLabel = formatClock(Math.floor(target / 3600) * 3600);
    return formatClock(target);
  }

  sandboxSetBudget(amount: number, mode: "set" | "add", title?: string) {
    const delta = mode === "set" ? amount - this.s.budget : amount;
    this.s.budget += delta;
    this.addTransaction(delta, title ?? (delta >= 0 ? "Zasilenie z rezerwy celowej" : "Kara umowna"));
    return this.s.budget;
  }

  sandboxSetScore(score: number) {
    for (const district of this.districts.values()) this.s.satisfaction[district.id] = clamp(score, 0, 100);
    this.s.score = clamp(score, 0, 100);
    this.recomputeRating(false, 0);
    return this.s.score;
  }

  sandboxSetDistrict(query: string, value: number) {
    const lower = query.toLowerCase();
    const district = [...this.districts.values()].find((d) => d.name.toLowerCase().includes(lower));
    if (!district) throw new ApiError(404, `Nie znaleziono dzielnicy „${query}”.`);
    this.s.satisfaction[district.id] = clamp(value, 0, 100);
    return district.name;
  }

  sandboxComment(message: string, districtQuery?: string, points?: number) {
    const lower = (districtQuery ?? "").toLowerCase();
    const district =
      [...this.districts.values()].find((d) => lower && d.name.toLowerCase().includes(lower)) ??
      [...this.districts.values()][Math.floor(this.random() * this.districts.size)];
    const value = points ?? 0;
    return this.pushComment(district.name, message, value, value > 0 ? "POSITIVE" : value < 0 ? "ANGRY" : "NEUTRAL");
  }

  sandboxTireDriver(query?: string) {
    const drivers = Object.values(this.s.drivers).filter((d) => d.vehicleId && (d.state === "ON_DUTY_DRIVING" || d.state === "OVERTIME"));
    const driver = query
      ? drivers.find((d) => d.employeeCode.toLowerCase() === query.toLowerCase() || `${d.firstName} ${d.lastName}`.toLowerCase().includes(query.toLowerCase()))
      : drivers.sort((a, b) => b.continuous - a.continuous)[0];
    if (!driver) throw new ApiError(404, "Nie znaleziono kierowcy na trasie.");
    driver.continuous = Math.max(driver.continuous, 252);
    driver.fatigue = Math.max(driver.fatigue, 84);
    this.driverReliefStrategy();
    return driver;
  }

  sandboxBreakVehicle(query?: string) {
    const vehicles = Object.values(this.s.vehicles).filter((v) => v.routeId && !v.broken);
    const vehicle = query ? vehicles.find((v) => v.sideNumber.toLowerCase() === query.toLowerCase()) : vehicles[Math.floor(this.random() * vehicles.length)];
    if (!vehicle) throw new ApiError(404, "Nie znaleziono pojazdu na trasie.");
    const incident: SimIncident = {
      id: randomUUID(),
      title: `Awaria pojazdu ${vehicle.sideNumber}`,
      description: `${this.models.get(vehicle.modelCode)?.modelName} stanął na linii ${this.s.routes[vehicle.routeId!]?.lineNumber}.`,
      scenarioType: null,
      severity: "MEDIUM",
      epicenter: { lat: vehicle.lat, lng: vehicle.lng },
      remainingTicks: 180,
      totalTicks: 180,
      active: true,
      effects: [
        {
          type: "VEHICLE_BREAKDOWN",
          description: `Awaria ${vehicle.sideNumber}`,
          segmentIds: [],
          stopIds: [],
          amount: 0,
          vehicleId: vehicle.id,
          saved: {},
        },
      ],
    };
    this.applyEffect(incident.effects[0]);
    this.s.incidents[incident.id] = incident;
    this.emit("INCIDENT_STARTED", `${incident.title}: ${incident.description}`, "danger");
    return incident;
  }

  publishUi(command: SandboxUiCommand) {
    this.publish("/topic/sandbox/ui", command);
  }

  findRouteByLine(line: string) {
    return this.routesForLine(line)[0] ?? Object.values(this.s.routes).find((r) => r.lineNumber === line) ?? null;
  }

  findDriver(query: string) {
    const lower = query.toLowerCase();
    return Object.values(this.s.drivers).find(
      (d) => d.employeeCode.toLowerCase() === lower || `${d.firstName} ${d.lastName}`.toLowerCase().includes(lower),
    );
  }

  mostTiredDriver() {
    return Object.values(this.s.drivers).sort((a, b) => b.fatigue - a.fatigue)[0];
  }

  findStopByName(query: string) {
    const lower = query.toLowerCase();
    return Object.values(this.s.stops).find((s) => s.name.toLowerCase() === lower) ?? Object.values(this.s.stops).find((s) => s.name.toLowerCase().includes(lower));
  }

  segmentForStopBuild(): { segmentId: string; coordinates: Coordinates } | null {
    const route = this.findRouteByLine("50");
    if (!route) return null;
    const index = Math.floor(route.path.length * 0.62);
    for (let i = index; i < route.path.length; i++) {
      const segment = this.s.segments[route.path[i]];
      if (segment && segment.lengthKm > 0.35 && !segment.blocked) {
        const a = this.s.stops[segment.fromNodeId];
        const b = this.s.stops[segment.toNodeId];
        return { segmentId: segment.id, coordinates: { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 } };
      }
    }
    return null;
  }

  status() {
    const t = this.telemetry();
    return {
      clock: t.simulatedClock,
      speed: t.speed,
      budget: t.budget,
      rating: { ...t.rating, rankLabel: RANK_LABELS[t.rating.rank] },
      totals: t.totals,
      incidents: t.activeIncidents.map((i) => ({ id: i.id, title: i.title, severity: i.severity, remainingTicks: i.remainingTicks })),
      pendingRecommendations: this.s.recommendations
        .filter((r) => r.status === "PENDING")
        .map((r) => ({ id: r.id, title: r.title, confidence: r.confidenceScore, cost: r.totalCost })),
      history: this.s.history.slice(),
      saves: this.listSaves().length,
    };
  }
}
