import type { SegmentType } from "../src/types/diskrak";

export interface GraphStop {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface GraphSegment {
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

export type SegmentPredicate = (segment: GraphSegment) => boolean;

export const tramTraversable: SegmentPredicate = (s) => !s.blocked && s.type === "TRAM_TRACK" && s.hasPowerSupply;

export const busTraversable: SegmentPredicate = (s) => !s.blocked && (s.type === "BUS_LANE" || s.type === "MIXED_ROAD");

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function bearingDeg(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(bLng - aLng)) * Math.cos(toRad(bLat));
  const x =
    Math.cos(toRad(aLat)) * Math.sin(toRad(bLat)) -
    Math.sin(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.cos(toRad(bLng - aLng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function travelMinutes(segment: GraphSegment): number {
  if (segment.blocked) return Number.POSITIVE_INFINITY;
  const speed = segment.baseSpeedKmh / Math.max(1, segment.congestionFactor);
  return (segment.lengthKm / Math.max(1, speed)) * 60;
}

class MinHeap {
  private items: { key: string; priority: number }[] = [];

  push(key: string, priority: number) {
    this.items.push({ key, priority });
    let i = this.items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.items[parent].priority <= this.items[i].priority) break;
      [this.items[parent], this.items[i]] = [this.items[i], this.items[parent]];
      i = parent;
    }
  }

  pop(): { key: string; priority: number } | undefined {
    if (this.items.length === 0) return undefined;
    const top = this.items[0];
    const last = this.items.pop()!;
    if (this.items.length > 0) {
      this.items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let smallest = i;
        if (l < this.items.length && this.items[l].priority < this.items[smallest].priority) smallest = l;
        if (r < this.items.length && this.items[r].priority < this.items[smallest].priority) smallest = r;
        if (smallest === i) break;
        [this.items[smallest], this.items[i]] = [this.items[i], this.items[smallest]];
        i = smallest;
      }
    }
    return top;
  }

  get size() {
    return this.items.length;
  }
}

export class CityGraph {
  private outgoing = new Map<string, GraphSegment[]>();
  private byPair = new Map<string, GraphSegment[]>();

  constructor(
    private readonly stops: Record<string, GraphStop>,
    private readonly segments: Record<string, GraphSegment>,
  ) {
    this.rebuild();
  }

  rebuild() {
    this.outgoing.clear();
    this.byPair.clear();
    for (const segment of Object.values(this.segments)) {
      const list = this.outgoing.get(segment.fromNodeId) ?? [];
      list.push(segment);
      this.outgoing.set(segment.fromNodeId, list);
      const key = `${segment.fromNodeId}>${segment.toNodeId}`;
      const pair = this.byPair.get(key) ?? [];
      pair.push(segment);
      this.byPair.set(key, pair);
    }
  }

  outgoingOf(stopId: string): GraphSegment[] {
    return this.outgoing.get(stopId) ?? [];
  }

  segmentsBetween(fromId: string, toId: string): GraphSegment[] {
    return this.byPair.get(`${fromId}>${toId}`) ?? [];
  }

  findShortestPath(
    startIds: string[],
    endIds: string[],
    canTraverse: SegmentPredicate,
    maxMinutes = 240,
  ): GraphSegment[] | null {
    const targets = new Set(endIds);
    const dist = new Map<string, number>();
    const prev = new Map<string, GraphSegment>();
    const heap = new MinHeap();
    for (const id of startIds) {
      dist.set(id, 0);
      heap.push(id, 0);
    }
    while (heap.size > 0) {
      const current = heap.pop()!;
      if (current.priority > (dist.get(current.key) ?? Number.POSITIVE_INFINITY)) continue;
      if (targets.has(current.key) && !startIds.includes(current.key)) {
        const path: GraphSegment[] = [];
        let node = current.key;
        while (prev.has(node)) {
          const segment = prev.get(node)!;
          path.push(segment);
          node = segment.fromNodeId;
        }
        return path.reverse();
      }
      if (current.priority > maxMinutes) break;
      for (const segment of this.outgoingOf(current.key)) {
        if (!canTraverse(segment)) continue;
        const cost = current.priority + travelMinutes(segment);
        if (cost < (dist.get(segment.toNodeId) ?? Number.POSITIVE_INFINITY)) {
          dist.set(segment.toNodeId, cost);
          prev.set(segment.toNodeId, segment);
          heap.push(segment.toNodeId, cost);
        }
      }
    }
    return null;
  }

  stopIdsByName(name: string): string[] {
    const lower = name.toLowerCase();
    return Object.values(this.stops)
      .filter((s) => s.name.toLowerCase() === lower)
      .map((s) => s.id);
  }

  stopIdsByPrefix(prefix: string): string[] {
    const lower = prefix.toLowerCase();
    return Object.values(this.stops)
      .filter((s) => s.name.toLowerCase().startsWith(lower))
      .map((s) => s.id);
  }

  segmentsNear(lat: number, lng: number, radiusKm: number, predicate: SegmentPredicate = () => true): GraphSegment[] {
    return Object.values(this.segments).filter((segment) => {
      if (!predicate(segment)) return false;
      const a = this.stops[segment.fromNodeId];
      const b = this.stops[segment.toNodeId];
      if (!a || !b) return false;
      const midLat = (a.lat + b.lat) / 2;
      const midLng = (a.lng + b.lng) / 2;
      return haversineKm(lat, lng, midLat, midLng) <= radiusKm;
    });
  }
}
