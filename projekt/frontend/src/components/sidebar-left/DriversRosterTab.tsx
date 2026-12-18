"use client";

import { Button, Chip, ScrollShadow, SearchField, Skeleton, ToggleButton, ToggleButtonGroup, Tooltip } from "@heroui/react";
import { IdCard, TriangleAlert, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { api, useDrivers } from "@/lib/api";
import { formatHm, formatPln } from "@/lib/format";
import { notify, notifyError } from "@/lib/notify";
import { DRIVER_STATE_LABEL, DRIVER_STATE_TONE } from "@/lib/labels";
import { useUi } from "@/store/ui";
import type { DriverCardDTO } from "@/types/diskrak";
import { DriverAvatar } from "../ui/DriverAvatar";
import { EmptyState, PanelHeader } from "../ui/PanelHeader";

type Filter = "all" | "alert" | "driving" | "break" | "resting";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Wszyscy" },
  { id: "alert", label: "Uwaga" },
  { id: "driving", label: "Jadą" },
  { id: "break", label: "Przerwa" },
  { id: "resting", label: "Wolni" },
];

function needsAttention(d: DriverCardDTO) {
  return d.approachingLimit || d.currentState === "REFUSED_TO_WORK" || d.currentState === "OVERTIME" || d.fatigueLevel >= 75;
}

function matchesFilter(d: DriverCardDTO, filter: Filter) {
  switch (filter) {
    case "alert":
      return needsAttention(d);
    case "driving":
      return d.currentState === "ON_DUTY_DRIVING" || d.currentState === "OVERTIME";
    case "break":
      return d.currentState === "ON_MANDATORY_BREAK";
    case "resting":
      return d.currentState === "RESTING";
    default:
      return true;
  }
}

function DriverRow({ driver, selected, onSelect }: { driver: DriverCardDTO; selected: boolean; onSelect: () => void }) {
  const fatigueTone = driver.fatigueLevel >= 80 ? "text-danger" : driver.fatigueLevel >= 60 ? "text-warning" : "text-success";
  const continuousRatio = driver.continuousDrivingMinutes / driver.maxContinuousMinutes;
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors duration-150 ${
          selected ? "bg-accent/12 ring-1 ring-accent/50" : "hover:bg-[var(--surface-secondary)]"
        }`}
      >
        <DriverAvatar seed={driver.avatarSeed} firstName={driver.firstName} lastName={driver.lastName} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {driver.firstName} {driver.lastName}
          </p>
          <p className="truncate text-xs text-muted">
            {driver.employeeCode}
            {driver.assignedLineNumber ? ` · linia ${driver.assignedLineNumber} · ${driver.assignedVehicleSideNumber}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Chip size="sm" variant="soft" color={DRIVER_STATE_TONE[driver.currentState]}>
            {DRIVER_STATE_LABEL[driver.currentState]}
          </Chip>
          <span className="flex items-center gap-1.5 text-[11px] text-muted">
            <span className={`tabular ${continuousRatio >= 0.92 ? "text-danger" : continuousRatio >= 0.85 ? "text-warning" : ""}`}>
              {formatHm(driver.continuousDrivingMinutes)}
            </span>
            ·<span className={`tabular font-semibold ${fatigueTone}`}>{driver.fatigueLevel}%</span>
            {needsAttention(driver) && <TriangleAlert className="size-3 text-warning" aria-label="Wymaga uwagi" />}
          </span>
        </div>
      </button>
    </li>
  );
}

export function DriversRosterTab() {
  const { data, isLoading } = useDrivers(true);
  const selectedDriverId = useUi((s) => s.selectedDriverId);
  const selectDriver = useUi((s) => s.selectDriver);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [recruiting, setRecruiting] = useState(false);

  const drivers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? [])
      .filter((d) => matchesFilter(d, filter))
      .filter(
        (d) =>
          !q ||
          `${d.firstName} ${d.lastName}`.toLowerCase().includes(q) ||
          d.employeeCode.toLowerCase().includes(q) ||
          (d.assignedLineNumber ?? "").toLowerCase() === q,
      )
      .sort((a, b) => Number(needsAttention(b)) - Number(needsAttention(a)) || b.fatigueLevel - a.fatigueLevel);
  }, [data, query, filter]);

  const onDuty = data?.filter((d) => d.currentState === "ON_DUTY_DRIVING" || d.currentState === "OVERTIME").length ?? 0;
  const alerts = data?.filter(needsAttention).length ?? 0;

  const recruit = async () => {
    setRecruiting(true);
    try {
      const driver = await api.recruit();
      notify("success", "Nowy kierowca w kadrze", `${driver.firstName} ${driver.lastName} · ${driver.traitName}`);
      selectDriver(driver.id);
    } catch (error) {
      notifyError(error, "Nie zatrudniono kierowcy");
    } finally {
      setRecruiting(false);
    }
  };

  return (
    <>
      <PanelHeader
        title="Kadry i tachografy"
        meta={data ? `${data.length} kierowców · ${onDuty} na trasie${alerts > 0 ? ` · ${alerts} wymaga uwagi` : ""}` : "Ładowanie kadry…"}
        actions={
          <Tooltip delay={300}>
            <Tooltip.Trigger>
              <Button size="sm" variant="secondary" onPress={recruit} isPending={recruiting}>
                <UserPlus className="size-4" />
                Zatrudnij
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content>Losowy kierowca z kartą MPK · rekrutacja {formatPln(2500)}</Tooltip.Content>
          </Tooltip>
        }
      />
      <div className="space-y-2.5 px-3 pt-3">
        <SearchField value={query} onChange={setQuery} aria-label="Szukaj kierowcy" fullWidth>
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="Nazwisko, kod MPK albo numer linii" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
        <ToggleButtonGroup
          aria-label="Filtr stanu"
          selectionMode="single"
          disallowEmptySelection
          size="sm"
          fullWidth
          selectedKeys={[filter]}
          onSelectionChange={(keys) => setFilter(([...keys][0] as Filter) ?? "all")}
        >
          {FILTERS.map((f, i) => (
            <ToggleButton key={f.id} id={f.id} className="px-2">
              {i > 0 && <ToggleButtonGroup.Separator />}
              {f.label}
              {f.id === "alert" && alerts > 0 ? <span className="tabular ml-1 text-warning">{alerts}</span> : null}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </div>
      <ScrollShadow className="mt-2 min-h-0 flex-1 px-2 pb-3" size={28}>
        {isLoading && !data && (
          <div className="space-y-2 px-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-xl" />
            ))}
          </div>
        )}
        {data && drivers.length === 0 && (
          <EmptyState icon={<IdCard className="size-5" />} title="Nikt nie pasuje do filtra">
            Zmień filtr albo wyczyść wyszukiwanie.
          </EmptyState>
        )}
        <ul className="space-y-0.5">
          {drivers.map((driver) => (
            <DriverRow key={driver.id} driver={driver} selected={driver.id === selectedDriverId} onSelect={() => selectDriver(driver.id === selectedDriverId ? null : driver.id)} />
          ))}
        </ul>
      </ScrollShadow>
    </>
  );
}
