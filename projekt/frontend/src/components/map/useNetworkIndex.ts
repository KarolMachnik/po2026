"use client";

import { useMemo } from "react";
import { useTopology } from "@/lib/api";
import type { SegmentType, StopNodeDTO, TrackSegmentDTO } from "@/types/diskrak";

export type LatLngTuple = [number, number];

export interface SegmentPair {
  key: string;
  fromId: string;
  toId: string;
  segmentIds: string[];
  types: Set<SegmentType>;
  positions: [LatLngTuple, LatLngTuple];
}

export interface NetworkIndex {
  stops: Map<string, StopNodeDTO>;
  segments: Map<string, TrackSegmentDTO>;
  pairs: SegmentPair[];
  tramLines: LatLngTuple[][];
  roadLines: LatLngTuple[][];
  depots: StopNodeDTO[];
  byCoord: Map<string, StopNodeDTO>;
  districtNames: Map<string, string>;
}

export function buildNetworkIndex(stopsList: StopNodeDTO[], segmentsList: TrackSegmentDTO[], districts: { id: string; name: string }[]): NetworkIndex {
  const stops = new Map(stopsList.map((s) => [s.id, s]));
  const segments = new Map(segmentsList.map((s) => [s.id, s]));
  const byPair = new Map<string, SegmentPair>();
  for (const segment of segmentsList) {
    const a = stops.get(segment.fromNodeId);
    const b = stops.get(segment.toNodeId);
    if (!a || !b) continue;
    const [first, second] = segment.fromNodeId < segment.toNodeId ? [a, b] : [b, a];
    const key = `${first.id}|${second.id}`;
    const pair = byPair.get(key);
    if (pair) {
      pair.segmentIds.push(segment.id);
      pair.types.add(segment.type);
    } else {
      byPair.set(key, {
        key,
        fromId: segment.fromNodeId,
        toId: segment.toNodeId,
        segmentIds: [segment.id],
        types: new Set([segment.type]),
        positions: [
          [a.coordinates.lat, a.coordinates.lng],
          [b.coordinates.lat, b.coordinates.lng],
        ],
      });
    }
  }
  const pairs = [...byPair.values()];
  return {
    stops,
    segments,
    pairs,
    tramLines: pairs.filter((p) => p.types.has("TRAM_TRACK")).map((p) => p.positions),
    roadLines: pairs.filter((p) => !p.types.has("TRAM_TRACK")).map((p) => p.positions),
    depots: stopsList.filter((s) => s.depot),
    byCoord: new Map(stopsList.map((s) => [coordKey(s.coordinates.lat, s.coordinates.lng), s])),
    districtNames: new Map(districts.map((d) => [d.id, d.name])),
  };
}

export function coordKey(lat: number, lng: number) {
  return `${lat.toFixed(5)},${lng.toFixed(5)}`;
}

export function useNetworkIndex(): NetworkIndex | null {
  const { data } = useTopology();
  return useMemo(() => (data ? buildNetworkIndex(data.stops, data.segments, data.districts) : null), [data]);
}

export function segmentPositions(index: NetworkIndex, segmentId: string): [LatLngTuple, LatLngTuple] | null {
  const segment = index.segments.get(segmentId);
  if (!segment) return null;
  const a = index.stops.get(segment.fromNodeId);
  const b = index.stops.get(segment.toNodeId);
  if (!a || !b) return null;
  return [
    [a.coordinates.lat, a.coordinates.lng],
    [b.coordinates.lat, b.coordinates.lng],
  ];
}
