"use client";

import { Tabs } from "@heroui/react";
import { useUi, type NetworkSection } from "@/store/ui";
import { PanelHeader } from "../ui/PanelHeader";
import { BuildStopSection } from "./network/BuildStopSection";
import { NewLineSection } from "./network/NewLineSection";
import { RoutePreviewSection } from "./network/RoutePreviewSection";

export function NetworkCreatorTab() {
  const section = useUi((s) => s.networkSection);
  const setNetworkSection = useUi((s) => s.setNetworkSection);

  return (
    <>
      <PanelHeader title="Kreator sieci" meta="Podgląd tras, budowa przystanków i linie zastępcze" />
      <Tabs
        selectedKey={section}
        onSelectionChange={(key) => setNetworkSection(String(key) as NetworkSection)}
        variant="secondary"
        className="flex min-h-0 flex-1 flex-col"
      >
        <Tabs.ListContainer className="px-3 pt-2">
          <Tabs.List aria-label="Tryb kreatora" className="w-full">
            <Tabs.Tab id="preview">
              Podgląd trasy
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="stop">
              Przystanek
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="line">
              Nowa linia
              <Tabs.Indicator />
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
        <Tabs.Panel id="preview" className="flex min-h-0 flex-1 flex-col">
          <RoutePreviewSection />
        </Tabs.Panel>
        <Tabs.Panel id="stop" className="flex min-h-0 flex-1 flex-col">
          <BuildStopSection />
        </Tabs.Panel>
        <Tabs.Panel id="line" className="flex min-h-0 flex-1 flex-col">
          <NewLineSection />
        </Tabs.Panel>
      </Tabs>
    </>
  );
}
