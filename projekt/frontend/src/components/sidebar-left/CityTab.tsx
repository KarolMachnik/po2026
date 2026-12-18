"use client";

import { DistrictsMoodPanel } from "../sidebar-right/DistrictsMoodPanel";
import { ScenarioInjector } from "../sidebar-right/ScenarioInjector";
import { SpottedMpkFeed } from "../sidebar-right/SpottedMpkFeed";

export function CityTab() {
  return (
    <div className="city-stack flex min-h-0 flex-1 flex-col">
      <DistrictsMoodPanel />
      <SpottedMpkFeed />
      <ScenarioInjector />
    </div>
  );
}
