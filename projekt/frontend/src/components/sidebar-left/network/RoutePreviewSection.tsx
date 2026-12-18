"use client";

import { Button, Chip, ScrollShadow, SearchField, Skeleton } from "@heroui/react";
import { ArrowLeftRight, ChevronLeft, MapPinPlus, Route, TriangleAlert, Waypoints } from "lucide-react";
import { useMemo, useState } from "react";
import { useRoutePreview, useRoutes } from "@/lib/api";
import { formatDecimal, formatMinutes } from "@/lib/format";
import { ROUTE_TYPE_LABEL } from "@/lib/labels";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";
import type { RouteSummaryDTO, RouteType } from "@/types/diskrak";
import { LineBadge, lineTone } from "../../ui/LineBadge";
import { EmptyState, SectionTitle, StatRow } from "../../ui/PanelHeader";

const GROUPS: { type: RouteType; label: string }[] = [
  { type: "PERMANENT_TRAM", label: "Tramwaje" },
  { type: "PERMANENT_BUS", label: "Autobusy" },
  { type: "TEMPORARY_REPLACEMENT", label: "Zastępcze i specjalne" },
];

function compareLines(a: string, b: string) {
  const na = Number.parseInt(a, 10);
  const nb = Number.parseInt(b, 10);
  if (Number.isNaN(na) || Number.isNaN(nb)) return a.localeCompare(b);
  return na - nb || a.localeCompare(b);
}

function LinePicker({ routes, onPick }: { routes: RouteSummaryDTO[]; onPick: (line: string) => void }) {
  const [query, setQuery] = useState("");
  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = routes.filter(
      (r) =>
        !q ||
        r.lineNumber.toLowerCase().startsWith(q) ||
        r.firstStopName.toLowerCase().includes(q) ||
        r.lastStopName.toLowerCase().includes(q) ||
        (r.headsign ?? "").toLowerCase().includes(q),
    );
    return GROUPS.map((group) => ({
      ...group,
      lines: [...new Set(matches.filter((r) => r.routeType === group.type).map((r) => r.lineNumber))].sort(compareLines),
    })).filter((g) => g.lines.length > 0);
  }, [routes, query]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-4 pt-3">
        <SearchField value={query} onChange={setQuery} aria-label="Szukaj linii" fullWidth>
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="Numer linii lub przystanek, np. 50 albo Kurdwanów" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      </div>
      <ScrollShadow className="min-h-0 flex-1 px-4 py-3" size={28}>
        {grouped.length === 0 && (
          <EmptyState icon={<Route className="size-5" />} title="Brak pasujących linii">
            Spróbuj numeru (np. 18) albo nazwy pętli.
          </EmptyState>
        )}
        {grouped.map((group) => (
          <section key={group.type} className="mb-4">
            <SectionTitle aside={<span className="text-xs text-muted">{group.lines.length}</span>}>{group.label}</SectionTitle>
            <div className="flex flex-wrap gap-1.5">
              {group.lines.map((line) => (
                <button
                  key={line}
                  type="button"
                  onClick={() => onPick(line)}
                  className={`readout h-8 min-w-11 rounded-lg px-2 text-[15px] font-bold transition-[transform,filter] duration-150 hover:brightness-110 active:scale-95 ${lineTone(group.type)}`}
                >
                  {line}
                </button>
              ))}
            </div>
          </section>
        ))}
      </ScrollShadow>
    </div>
  );
}

function RouteDetails({ routes, routeId, onBack }: { routes: RouteSummaryDTO[]; routeId: string; onBack: () => void }) {
  const previewRoute = useUi((s) => s.previewRoute);
  const setNetworkSection = useUi((s) => s.setNetworkSection);
  const { data: preview, isLoading } = useRoutePreview(routeId, 6000);
  const summary = routes.find((r) => r.id === routeId);
  const variants = routes.filter((r) => r.lineNumber === summary?.lineNumber && r.routeType === summary?.routeType);
  const lineRouteIds = useMemo(() => new Set(variants.map((v) => v.id)), [variants]);
  const vehicles = useLive((s) => s.telemetry?.vehicles.filter((v) => v.routeId && lineRouteIds.has(v.routeId)).length ?? 0);

  if (!summary) return null;
  const bottlenecks = new Set(preview?.bottleneckStopNames ?? []);
  let cumulative = 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-4 pt-3">
        <Button size="sm" variant="ghost" onPress={onBack} className="-ml-2 text-muted">
          <ChevronLeft className="size-4" />
          Wszystkie linie
        </Button>
        <div className="mt-2 flex items-center gap-3">
          <LineBadge line={summary.lineNumber} type={summary.routeType} size="lg" />
          <div className="min-w-0">
            <p className="truncate font-semibold">
              {summary.firstStopName} → {summary.lastStopName}
            </p>
            <div className="mt-1 flex items-center gap-1.5">
              <Chip size="sm" variant="soft" color={summary.temporary ? "warning" : "success"}>
                {summary.temporary ? "Zastępcza" : "Aktywna"}
              </Chip>
              <span className="text-xs text-muted">{ROUTE_TYPE_LABEL[summary.routeType]}</span>
            </div>
          </div>
        </div>
        {variants.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {variants.slice(0, 4).map((variant) => (
              <Button
                key={variant.id}
                size="sm"
                variant={variant.id === routeId ? "secondary" : "ghost"}
                onPress={() => previewRoute(variant.id)}
                className="max-w-full"
              >
                <ArrowLeftRight className="size-3.5 shrink-0" />
                <span className="truncate">→ {variant.lastStopName}</span>
              </Button>
            ))}
          </div>
        )}
      </div>

      <div className="mx-4 mt-3 rounded-xl bg-[var(--surface-secondary)] px-3.5 py-2.5">
        {isLoading || !preview ? (
          <div className="space-y-2 py-1">
            <Skeleton className="h-3 w-full rounded" />
            <Skeleton className="h-3 w-4/5 rounded" />
            <Skeleton className="h-3 w-3/5 rounded" />
          </div>
        ) : (
          <>
            <StatRow label="Długość" value={`${formatDecimal(preview.totalDistanceKm)} km`} />
            <StatRow label="Czas przejazdu" value={`~${formatMinutes(preview.estimatedTravelMinutes)}`} />
            <StatRow label="Pojazdy na linii" value={vehicles} />
            <StatRow label="Częstotliwość" value={`co ${summary.frequencyMinutes} min`} />
            <StatRow
              label="Wąskie gardła"
              value={preview.bottleneckStopNames.length === 0 ? "brak" : preview.bottleneckStopNames.length}
              tone={preview.bottleneckStopNames.length > 0 ? "warning" : undefined}
            />
          </>
        )}
      </div>

      <ScrollShadow className="mt-3 min-h-0 flex-1 px-4 pb-3" size={28}>
        <SectionTitle aside={<span className="text-xs text-muted">{summary.stopCount} przyst.</span>}>Przystanki na trasie</SectionTitle>
        {preview && (
          <ol className="relative ml-1.5 border-l border-separator">
            {preview.stopNames.map((name, i) => {
              const leg = i === 0 ? 0 : (preview.stopLegMinutes?.[i - 1] ?? 0);
              cumulative += leg;
              const warn = bottlenecks.has(name);
              const terminus = i === 0 || i === preview.stopNames.length - 1;
              return (
                <li key={`${name}-${i}`} className="relative py-1.5 pl-4">
                  <span
                    className={`absolute top-1/2 -left-[5px] size-2.5 -translate-y-1/2 rounded-full border-2 border-[var(--surface)] ${
                      warn ? "bg-danger" : terminus ? "bg-tram" : "bg-[oklch(0.75_0.03_240)]"
                    }`}
                  />
                  <div className="flex items-baseline gap-2">
                    <span className={`flex-1 truncate text-sm ${terminus ? "font-semibold" : ""}`}>{name}</span>
                    {i > 0 && preview.stopLegMinutes && <span className="tabular text-xs text-muted">+{leg} min</span>}
                    {preview.stopLegMinutes && <span className="tabular w-12 text-right text-xs text-foreground/80">{cumulative} min</span>}
                  </div>
                  {warn && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-warning">
                      <TriangleAlert className="size-3" />
                      Korek lub blokada na odcinku
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </ScrollShadow>

      <div className="grid grid-cols-2 gap-2 border-t border-separator p-3">
        <Button size="sm" variant="secondary" onPress={() => setNetworkSection("stop")}>
          <MapPinPlus className="size-4" />
          Dodaj przystanek
        </Button>
        <Button size="sm" variant="secondary" onPress={() => setNetworkSection("line")}>
          <Waypoints className="size-4" />
          Linia „Za Tramwaj”
        </Button>
      </div>
    </div>
  );
}

export function RoutePreviewSection() {
  const { data: routes, isLoading } = useRoutes();
  const previewRouteId = useUi((s) => s.previewRouteId);
  const previewRoute = useUi((s) => s.previewRoute);

  if (isLoading && !routes) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-10 rounded-lg" />
        <Skeleton className="h-24 rounded-lg" />
        <Skeleton className="h-24 rounded-lg" />
      </div>
    );
  }
  if (!routes) {
    return (
      <EmptyState icon={<Route className="size-5" />} title="Brak danych o liniach">
        Backend nie zwrócił listy linii (GET /api/network/routes).
      </EmptyState>
    );
  }
  if (previewRouteId && routes.some((r) => r.id === previewRouteId)) {
    return <RouteDetails routes={routes} routeId={previewRouteId} onBack={() => previewRoute(null)} />;
  }
  return (
    <LinePicker
      routes={routes}
      onPick={(line) => {
        const best = routes.filter((r) => r.lineNumber === line).sort((a, b) => b.stopCount - a.stopCount)[0];
        if (best) previewRoute(best.id);
      }}
    />
  );
}
