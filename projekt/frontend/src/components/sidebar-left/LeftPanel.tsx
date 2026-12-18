"use client";

import { useUi } from "@/store/ui";
import { AiAssistantTab } from "./AiAssistantTab";
import { CityTab } from "./CityTab";
import { DriversRosterTab } from "./DriversRosterTab";
import { NetworkCreatorTab } from "./NetworkCreatorTab";

export function LeftPanel() {
  const tab = useUi((s) => s.leftTab);
  return (
    <aside className="panel pointer-events-auto flex w-[396px] shrink-0 flex-col overflow-hidden" aria-label="Panel roboczy">
      {tab === "assistant" && <AiAssistantTab />}
      {tab === "network" && <NetworkCreatorTab />}
      {tab === "drivers" && <DriversRosterTab />}
      {tab === "city" && <CityTab />}
    </aside>
  );
}
