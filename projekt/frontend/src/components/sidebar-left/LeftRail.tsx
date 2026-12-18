"use client";

import { Badge, Button, Kbd, Popover, Tooltip } from "@heroui/react";
import { Bot, Building2, IdCard, Keyboard, PanelLeftClose, PanelLeftOpen, Route } from "lucide-react";
import type { ReactNode } from "react";
import { HOTKEYS } from "@/hooks/useHotkeys";
import { useDrivers, useRecommendations } from "@/lib/api";
import { useUi } from "@/store/ui";
import type { LeftPanelTab } from "@/types/diskrak";

function RailButton({
  tab,
  label,
  hotkey,
  icon,
  badge,
  badgeColor = "danger",
}: {
  tab: LeftPanelTab;
  label: string;
  hotkey: string;
  icon: ReactNode;
  badge?: number;
  badgeColor?: "danger" | "warning" | "accent";
}) {
  const active = useUi((s) => s.leftTab === tab && s.leftOpen);
  const setLeftTab = useUi((s) => s.setLeftTab);
  const button = (
    <Button
      isIconOnly
      variant={active ? "primary" : "ghost"}
      aria-label={label}
      aria-pressed={active}
      onPress={() => setLeftTab(tab)}
      className={`size-11 rounded-xl ${active ? "" : "text-muted"}`}
    >
      {icon}
    </Button>
  );
  return (
    <Tooltip delay={200}>
      <Tooltip.Trigger>
        {badge && badge > 0 ? (
          <Badge.Anchor>
            {button}
            <Badge color={badgeColor} size="sm">
              {badge}
            </Badge>
          </Badge.Anchor>
        ) : (
          button
        )}
      </Tooltip.Trigger>
      <Tooltip.Content placement="right">
        {label} <Kbd className="ml-1">{hotkey}</Kbd>
      </Tooltip.Content>
    </Tooltip>
  );
}

export function LeftRail() {
  const { data: recommendations } = useRecommendations();
  const { data: drivers } = useDrivers(false);
  const leftOpen = useUi((s) => s.leftOpen);
  const toggleLeft = useUi((s) => s.toggleLeft);
  const pending = recommendations?.filter((r) => r.status === "PENDING").length ?? 0;
  const driverAlerts = drivers?.filter((d) => d.approachingLimit || d.currentState === "REFUSED_TO_WORK").length ?? 0;

  return (
    <nav aria-label="Panele dyspozytora" className="panel pointer-events-auto flex w-14 shrink-0 flex-col items-center gap-2 py-3">
      <RailButton tab="assistant" label="Asystent AI" hotkey="Q" icon={<Bot className="size-5" />} badge={pending} />
      <RailButton tab="network" label="Kreator sieci" hotkey="W" icon={<Route className="size-5" />} />
      <RailButton tab="drivers" label="Kadry i tachografy" hotkey="E" icon={<IdCard className="size-5" />} badge={driverAlerts} badgeColor="warning" />
      <RailButton tab="city" label="Dzielnice i zdarzenia" hotkey="D" icon={<Building2 className="size-5" />} />
      <div className="flex-1" />
      <Popover>
        <Popover.Trigger>
          <Button isIconOnly variant="ghost" aria-label="Skróty klawiszowe" className="size-10 text-muted">
            <Keyboard className="size-5" />
          </Button>
        </Popover.Trigger>
        <Popover.Content placement="right bottom" className="w-80">
          <Popover.Dialog>
            <Popover.Heading className="panel-title mb-3">Skróty klawiszowe</Popover.Heading>
            <ul className="space-y-2 text-sm">
              {HOTKEYS.map((hotkey) => (
                <li key={hotkey.keys} className="flex items-center justify-between gap-3">
                  <span className="text-muted">{hotkey.label}</span>
                  <Kbd>{hotkey.keys}</Kbd>
                </li>
              ))}
            </ul>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
      <Tooltip delay={200}>
        <Tooltip.Trigger>
          <Button isIconOnly variant="ghost" aria-label={leftOpen ? "Zwiń lewy panel" : "Rozwiń lewy panel"} onPress={toggleLeft} className="size-10 text-muted">
            {leftOpen ? <PanelLeftClose className="size-5" /> : <PanelLeftOpen className="size-5" />}
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content placement="right">{leftOpen ? "Zwiń lewy panel" : "Rozwiń lewy panel"}</Tooltip.Content>
      </Tooltip>
    </nav>
  );
}
