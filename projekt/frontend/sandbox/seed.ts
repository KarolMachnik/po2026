import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { RouteType, SegmentType, VehicleCategory } from "../src/types/diskrak";

type SqlValue = string | number | boolean | null;

export interface SeedDistrict {
  id: string;
  name: string;
  populationWeight: number;
  punctualityWeight: number;
  ecoFleetWeight: number;
  overcrowdingWeight: number;
  replacementSpeedWeight: number;
}

export interface SeedVehicleModel {
  code: string;
  modelName: string;
  category: VehicleCategory;
  maxCapacity: number;
  purchasePrice: number;
  costPerKm: number;
  ecoScore: number;
  hasAutonomousBattery: boolean;
  batteryCapacityKwh: number;
  energyConsumptionPerKm: number;
  fuelTankCapacityLiters: number;
}

export interface SeedStop {
  id: string;
  name: string;
  districtId: string;
  lat: number;
  lng: number;
  terminalLoop: boolean;
  pantographCharger: boolean;
  depot: boolean;
  depotCapacity: number;
  customBuilt: boolean;
  constructionCost: number;
}

export interface SeedSegment {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  type: SegmentType;
  lengthKm: number;
  baseSpeedKmh: number;
  hasPowerSupply: boolean;
  congestionFactor: number;
  blocked: boolean;
}

export interface SeedRoute {
  id: string;
  lineNumber: string;
  routeType: RouteType;
  frequencyMinutes: number;
  temporary: boolean;
  headsign: string | null;
  stopIds: string[];
  legMinutes: number[];
}

export interface Seed {
  districts: SeedDistrict[];
  models: SeedVehicleModel[];
  stops: SeedStop[];
  segments: SeedSegment[];
  routes: SeedRoute[];
}

const DEFAULT_SEED_PATH = path.resolve(
  __dirname,
  "../../backend/src/main/resources/db/migration/V5__seed_krakow_mpk_data.sql",
);

function parseTuples(body: string): SqlValue[][] {
  const rows: SqlValue[][] = [];
  let i = 0;
  const n = body.length;
  while (i < n) {
    while (i < n && body[i] !== "(") i++;
    if (i >= n) break;
    i++;
    const row: SqlValue[] = [];
    while (i < n) {
      while (body[i] === " " || body[i] === "\n" || body[i] === "\r" || body[i] === "\t") i++;
      if (body[i] === ")") {
        i++;
        break;
      }
      if (body[i] === ",") {
        i++;
        continue;
      }
      if (body[i] === "'") {
        i++;
        let value = "";
        while (i < n) {
          if (body[i] === "'" && body[i + 1] === "'") {
            value += "'";
            i += 2;
          } else if (body[i] === "'") {
            i++;
            break;
          } else {
            value += body[i];
            i++;
          }
        }
        row.push(value);
        continue;
      }
      let token = "";
      while (i < n && body[i] !== "," && body[i] !== ")") {
        token += body[i];
        i++;
      }
      token = token.trim();
      if (token === "TRUE") row.push(true);
      else if (token === "FALSE") row.push(false);
      else if (token === "NULL") row.push(null);
      else row.push(Number(token));
    }
    rows.push(row);
  }
  return rows;
}

function extractInsert(sql: string, table: string): SqlValue[][] {
  const pattern = new RegExp(`INSERT INTO ${table} \\([^)]*\\) VALUES\\s*`, "g");
  const result: SqlValue[][] = [];
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(sql)) !== null) {
    const start = match.index + match[0].length;
    const end = findStatementEnd(sql, start);
    result.push(...parseTuples(sql.slice(start, end)));
  }
  return result;
}

function findStatementEnd(sql: string, start: number): number {
  let inString = false;
  for (let i = start; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inString && sql[i + 1] === "'") {
        i++;
        continue;
      }
      inString = !inString;
    } else if (ch === ";" && !inString) {
      return i;
    }
  }
  return sql.length;
}

function md5Uuid(text: string): string {
  const hex = createHash("md5").update(text).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function deriveSegments(segments: SeedSegment[], routes: SeedRoute[]): SeedSegment[] {
  const pairKey = (a: string, b: string) => `${a}>${b}`;
  const busPairs = new Set<string>();
  const tramPairs = new Set<string>();
  for (const route of routes) {
    const isBus =
      route.routeType === "PERMANENT_BUS" ||
      (route.routeType === "TEMPORARY_REPLACEMENT" && route.lineNumber.length >= 3);
    const isTram =
      route.routeType === "PERMANENT_TRAM" ||
      (route.routeType === "TEMPORARY_REPLACEMENT" && route.lineNumber.length < 3);
    for (let i = 0; i + 1 < route.stopIds.length; i++) {
      const key = pairKey(route.stopIds[i], route.stopIds[i + 1]);
      if (isBus) busPairs.add(key);
      if (isTram) tramPairs.add(key);
    }
  }

  const all = [...segments];
  const nonTramPairs = new Set(all.filter((s) => s.type !== "TRAM_TRACK").map((s) => pairKey(s.fromNodeId, s.toNodeId)));
  for (const t of segments) {
    if (t.type !== "TRAM_TRACK") continue;
    const key = pairKey(t.fromNodeId, t.toNodeId);
    if (!busPairs.has(key) || nonTramPairs.has(key)) continue;
    all.push({
      id: md5Uuid(`ROAD_${t.id}`),
      fromNodeId: t.fromNodeId,
      toNodeId: t.toNodeId,
      type: "MIXED_ROAD",
      lengthKm: t.lengthKm,
      baseSpeedKmh: Math.min(t.baseSpeedKmh, 50),
      hasPowerSupply: false,
      congestionFactor: 1.4,
      blocked: false,
    });
  }

  const tramPairsPresent = new Set(all.filter((s) => s.type === "TRAM_TRACK").map((s) => pairKey(s.fromNodeId, s.toNodeId)));
  const candidates = all
    .filter((s) => s.type !== "TRAM_TRACK")
    .filter((s) => tramPairs.has(pairKey(s.fromNodeId, s.toNodeId)) && !tramPairsPresent.has(pairKey(s.fromNodeId, s.toNodeId)))
    .sort((a, b) =>
      a.fromNodeId === b.fromNodeId
        ? a.toNodeId === b.toNodeId
          ? a.id.localeCompare(b.id)
          : a.toNodeId.localeCompare(b.toNodeId)
        : a.fromNodeId.localeCompare(b.fromNodeId),
    );
  const added = new Set<string>();
  for (const t of candidates) {
    const key = pairKey(t.fromNodeId, t.toNodeId);
    if (added.has(key)) continue;
    added.add(key);
    all.push({
      id: md5Uuid(`TRACK_${t.id}`),
      fromNodeId: t.fromNodeId,
      toNodeId: t.toNodeId,
      type: "TRAM_TRACK",
      lengthKm: t.lengthKm,
      baseSpeedKmh: t.baseSpeedKmh,
      hasPowerSupply: true,
      congestionFactor: 1.05,
      blocked: false,
    });
  }
  return all;
}

export function loadSeed(seedPath = process.env.DISKRAK_SEED_SQL ?? DEFAULT_SEED_PATH): Seed {
  if (!existsSync(seedPath)) {
    throw new Error(`Nie znaleziono pliku seeda Krakowa: ${seedPath}`);
  }
  const sql = readFileSync(seedPath, "utf8");

  const districts: SeedDistrict[] = extractInsert(sql, "districts").map((r) => ({
    id: String(r[0]),
    name: String(r[1]),
    populationWeight: Number(r[2]),
    punctualityWeight: Number(r[3]),
    ecoFleetWeight: Number(r[4]),
    overcrowdingWeight: Number(r[5]),
    replacementSpeedWeight: Number(r[6]),
  }));

  const models: SeedVehicleModel[] = extractInsert(sql, "vehicle_models").map((r) => ({
    code: String(r[0]),
    modelName: String(r[1]),
    category: r[2] as VehicleCategory,
    maxCapacity: Number(r[3]),
    purchasePrice: Number(r[4]),
    costPerKm: Number(r[5]),
    ecoScore: Number(r[6]),
    hasAutonomousBattery: Boolean(r[7]),
    batteryCapacityKwh: Number(r[8]),
    energyConsumptionPerKm: Number(r[9]),
    fuelTankCapacityLiters: Number(r[10]),
  }));

  const stops: SeedStop[] = extractInsert(sql, "stop_nodes").map((r) => ({
    id: String(r[0]),
    name: String(r[1]),
    districtId: String(r[2]),
    lat: Number(r[3]),
    lng: Number(r[4]),
    terminalLoop: Boolean(r[5]),
    pantographCharger: Boolean(r[6]),
    depot: Boolean(r[7]),
    depotCapacity: Number(r[8]),
    customBuilt: Boolean(r[9]),
    constructionCost: Number(r[10]),
  }));

  const baseSegments: SeedSegment[] = extractInsert(sql, "track_segments").map((r) => ({
    id: String(r[0]),
    fromNodeId: String(r[1]),
    toNodeId: String(r[2]),
    type: r[3] as SegmentType,
    lengthKm: Number(r[4]),
    baseSpeedKmh: Number(r[5]),
    hasPowerSupply: Boolean(r[6]),
    congestionFactor: Number(r[7]),
    blocked: Boolean(r[8]),
  }));

  const routeRows = extractInsert(sql, "routes");
  const routeStops = extractInsert(sql, "route_stops");
  const stopsByRoute = new Map<string, { stopId: string; order: number; minutes: number }[]>();
  for (const r of routeStops) {
    const routeId = String(r[0]);
    const list = stopsByRoute.get(routeId) ?? [];
    list.push({ stopId: String(r[1]), order: Number(r[2]), minutes: Number(r[3]) });
    stopsByRoute.set(routeId, list);
  }

  const routes: SeedRoute[] = routeRows.map((r) => {
    const id = String(r[0]);
    const ordered = (stopsByRoute.get(id) ?? []).sort((a, b) => a.order - b.order);
    const stopIds: string[] = [];
    const legMinutes: number[] = [];
    for (const entry of ordered) {
      if (stopIds.length > 0 && stopIds[stopIds.length - 1] === entry.stopId) continue;
      if (stopIds.length > 0) legMinutes.push(Math.max(1, entry.minutes));
      stopIds.push(entry.stopId);
    }
    if (stopIds.length === 0) {
      const fromJson = JSON.parse(String(r[5])) as string[];
      for (const stopId of fromJson) {
        if (stopIds[stopIds.length - 1] === stopId) continue;
        if (stopIds.length > 0) legMinutes.push(2);
        stopIds.push(stopId);
      }
    }
    return {
      id,
      lineNumber: String(r[1]),
      routeType: r[2] as RouteType,
      frequencyMinutes: Number(r[3]),
      temporary: Boolean(r[4]),
      headsign: r[6] === null ? null : String(r[6]),
      stopIds,
      legMinutes,
    };
  });

  const segments = deriveSegments(baseSegments, routes);
  return { districts, models, stops, segments, routes };
}
