"use client";

import { Modal, Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAnalytics } from "@/lib/api";
import { formatNumber, formatPln } from "@/lib/format";
import { useLive } from "@/store/live";
import { useUi } from "@/store/ui";

const SERIES = {
  blue: "#3987e5",
  aqua: "#199e70",
  orange: "#d95926",
  violet: "#9085e9",
};

const STATUS = {
  good: "#0ca30c",
  warning: "#fab219",
  serious: "#ec835a",
  critical: "#d03b3b",
  info: "#3987e5",
};

const SURFACE = "#182130";
const GRID = "oklch(0.32 0.02 248)";
const TICK = { fill: "oklch(0.72 0.022 245)", fontSize: 12, fontFamily: "var(--font-barlow)" };

interface TooltipRow {
  name: string;
  value: number;
  color: string;
}

function ChartTooltip({ active, label, rows, format }: { active?: boolean; label?: ReactNode; rows: TooltipRow[]; format: (v: number) => string }) {
  if (!active || rows.length === 0) return null;
  return (
    <div className="rounded-lg border border-border bg-[var(--overlay)] px-3 py-2 text-sm shadow-xl">
      <p className="mb-1 font-semibold">{label}</p>
      <ul className="space-y-0.5">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm" style={{ background: row.color }} />
            <span className="text-muted">{row.name}</span>
            <span className="tabular ml-auto pl-3 font-semibold">{format(row.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function tooltipRows(payload: unknown): TooltipRow[] {
  if (!Array.isArray(payload)) return [];
  return payload.map((entry) => {
    const e = entry as { name?: string; value?: number; color?: string; payload?: { fill?: string } };
    return { name: String(e.name ?? ""), value: Number(e.value ?? 0), color: e.color ?? e.payload?.fill ?? "#888" };
  });
}

function LegendRow({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5 text-muted">
          <span className="size-2.5 rounded-sm" style={{ background: item.color }} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

function ChartCard({ title, subtitle, legend, children }: { title: string; subtitle: string; legend?: ReactNode; children: ReactNode }) {
  return (
    <section className="card-quiet flex min-h-[320px] flex-col rounded-2xl p-4">
      <header className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="panel-title">{title}</h3>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>
        {legend}
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  );
}

const thousands = (value: number) => `${formatNumber(value / 1000)} tys.`;

export function AnalyticsBarsModal() {
  const modal = useUi((s) => s.modal);
  const openModal = useUi((s) => s.openModal);
  const isOpen = modal === "analytics";
  const { data } = useAnalytics(isOpen);
  const clock = useLive((s) => s.telemetry?.simulatedClock.slice(0, 5));

  const financial = data?.financialBars.map((bar) => ({ ...bar, hourLabel: bar.hourLabel.replace("*", " ▸") })) ?? [];
  const districts = data?.districtBars ?? [];
  const lines = data?.linePerformanceBars.map((l) => ({ ...l, short: l.lineNumber.replace("Linia ", "") })) ?? [];
  const workforce = data?.driverWorkforceBars ?? [];
  const workforceColors = [STATUS.good, STATUS.warning, STATUS.info, STATUS.serious, STATUS.critical];
  const totals = financial.reduce(
    (acc, bar) => ({
      income: acc.income + bar.ticketRevenue + bar.citySubsidy,
      cost: acc.cost + bar.energyAndFuelCost + bar.driverWagesAndOvertime,
    }),
    { income: 0, cost: 0 },
  );

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => openModal(open ? "analytics" : null)} variant="blur">
      <Modal.Container size="cover" scroll="inside">
        <Modal.Dialog aria-label="Słupki podsumowujące" className="max-w-[1400px]">
          <Modal.CloseTrigger />
          <Modal.Header className="flex-row flex-wrap items-baseline gap-x-6 gap-y-1 pr-12">
            <Modal.Heading className="panel-title text-lg">Słupki podsumowujące zmianę</Modal.Heading>
            <span className="text-sm text-muted">stan na {clock ?? "—"} · odświeżanie co 5 s</span>
            {financial.length > 0 && (
              <span className="text-sm text-muted">
                Bilans okresu:{" "}
                <span className={`readout text-base font-semibold ${totals.income - totals.cost >= 0 ? "text-success" : "text-danger"}`}>
                  {formatPln(totals.income - totals.cost)}
                </span>
              </span>
            )}
          </Modal.Header>
          <Modal.Body>
            {!data ? (
              <div className="grid gap-4 lg:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-[320px] rounded-2xl" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                <ChartCard
                  title="Finanse godzinowe"
                  subtitle="Przychody z biletów i dotacja miasta vs energia/paliwo i płace (▸ godzina w toku)"
                  legend={
                    <LegendRow
                      items={[
                        { label: "Bilety", color: SERIES.blue },
                        { label: "Dotacja", color: SERIES.aqua },
                        { label: "Energia i paliwo", color: SERIES.orange },
                        { label: "Płace i nadgodziny", color: SERIES.violet },
                      ]}
                    />
                  }
                >
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={financial} barGap={2} barCategoryGap="18%" margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
                      <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="3 4" />
                      <XAxis dataKey="hourLabel" tick={TICK} axisLine={false} tickLine={false} />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} tickFormatter={thousands} width={64} />
                      <Tooltip
                        cursor={{ fill: "oklch(1 0 0 / 0.04)" }}
                        content={({ active, payload, label }) => <ChartTooltip active={active} label={`Godzina ${label}`} rows={tooltipRows(payload)} format={formatPln} />}
                      />
                      <Bar dataKey="ticketRevenue" name="Bilety" fill={SERIES.blue} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="citySubsidy" name="Dotacja" fill={SERIES.aqua} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="energyAndFuelCost" name="Energia i paliwo" fill={SERIES.orange} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="driverWagesAndOvertime" name="Płace i nadgodziny" fill={SERIES.violet} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Zadowolenie dzielnic" subtitle="Satysfakcja mieszkańców (%) obok średniego czasu oczekiwania — osiem największych dzielnic">
                  <div className="grid h-[260px] grid-cols-[1.6fr_1fr] gap-3">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={districts} layout="vertical" barCategoryGap="22%" margin={{ top: 0, right: 36, bottom: 0, left: 0 }}>
                        <CartesianGrid horizontal={false} stroke={GRID} strokeDasharray="3 4" />
                        <XAxis type="number" domain={[0, 100]} tick={TICK} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                        <YAxis type="category" dataKey="districtName" tick={TICK} axisLine={false} tickLine={false} width={150} />
                        <Tooltip
                          cursor={{ fill: "oklch(1 0 0 / 0.04)" }}
                          content={({ active, payload, label }) => (
                            <ChartTooltip active={active} label={label} rows={tooltipRows(payload)} format={(v) => `${v.toFixed(1).replace(".", ",")}%`} />
                          )}
                        />
                        <Bar dataKey="satisfactionPercent" name="Zadowolenie" radius={[0, 4, 4, 0]}>
                          {districts.map((d) => (
                            <Cell key={d.districtName} fill={d.satisfactionPercent >= 70 ? STATUS.good : d.satisfactionPercent >= 50 ? STATUS.warning : STATUS.critical} />
                          ))}
                          <LabelList dataKey="satisfactionPercent" position="right" formatter={(v) => `${Math.round(Number(v))}%`} style={{ ...TICK, fill: "oklch(0.92 0.01 240)" }} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={districts} layout="vertical" barCategoryGap="22%" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
                        <CartesianGrid horizontal={false} stroke={GRID} strokeDasharray="3 4" />
                        <XAxis type="number" tick={TICK} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}′`} />
                        <YAxis type="category" dataKey="districtName" hide />
                        <Tooltip
                          cursor={{ fill: "oklch(1 0 0 / 0.04)" }}
                          content={({ active, payload, label }) => (
                            <ChartTooltip active={active} label={label} rows={tooltipRows(payload)} format={(v) => `${v.toFixed(1).replace(".", ",")} min`} />
                          )}
                        />
                        <Bar dataKey="avgWaitMinutes" name="Średnie czekanie" fill={SERIES.blue} radius={[0, 4, 4, 0]}>
                          <LabelList dataKey="avgWaitMinutes" position="right" formatter={(v) => `${Number(v).toFixed(1).replace(".", ",")} min`} style={{ ...TICK, fill: "oklch(0.92 0.01 240)" }} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>

                <ChartCard
                  title="Wydajność linii"
                  subtitle="Przewiezieni pasażerowie i ci, którzy nie zmieścili się do pojazdu"
                  legend={
                    <LegendRow
                      items={[
                        { label: "Przewiezieni", color: SERIES.blue },
                        { label: "Zostali na przystanku", color: SERIES.orange },
                      ]}
                    />
                  }
                >
                  {lines.length === 0 ? (
                    <p className="grid h-[260px] place-items-center text-sm text-muted">Linie zaczną raportować po pierwszych przystankach.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={lines} barCategoryGap="24%" margin={{ top: 18, right: 4, bottom: 0, left: 4 }}>
                        <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="3 4" />
                        <XAxis dataKey="short" tick={TICK} axisLine={false} tickLine={false} />
                        <YAxis tick={TICK} axisLine={false} tickLine={false} tickFormatter={(v) => formatNumber(v)} width={52} />
                        <Tooltip
                          cursor={{ fill: "oklch(1 0 0 / 0.04)" }}
                          content={({ active, payload, label }) => {
                            const row = lines.find((l) => l.short === label);
                            return (
                              <ChartTooltip
                                active={active}
                                label={`Linia ${label}${row ? ` · punktualność ${Math.round(row.punctualityPercent)}%` : ""}`}
                                rows={tooltipRows(payload)}
                                format={(v) => `${formatNumber(v)} os.`}
                              />
                            );
                          }}
                        />
                        <Bar dataKey="passengersCarried" name="Przewiezieni" stackId="p" fill={SERIES.blue} stroke={SURFACE} strokeWidth={2} />
                        <Bar dataKey="passengersLeftBehind" name="Zostali na przystanku" stackId="p" fill={SERIES.orange} stroke={SURFACE} strokeWidth={2} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </ChartCard>

                <ChartCard title="Czas pracy kierowców" subtitle="Ilu kierowców jest w normie, blisko przerwy, na przerwie, w nadgodzinach i po limicie">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={workforce} barCategoryGap="28%" margin={{ top: 18, right: 4, bottom: 0, left: 4 }}>
                      <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="3 4" />
                      <XAxis dataKey="categoryLabel" tick={{ ...TICK, fontSize: 11 }} axisLine={false} tickLine={false} interval={0} />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} width={32} />
                      <Tooltip
                        cursor={{ fill: "oklch(1 0 0 / 0.04)" }}
                        content={({ active, payload, label }) => (
                          <ChartTooltip active={active} label={label} rows={tooltipRows(payload).map((r) => ({ ...r, name: "Kierowcy" }))} format={(v) => String(v)} />
                        )}
                      />
                      <Bar dataKey="driverCount" name="Kierowcy" radius={[4, 4, 0, 0]}>
                        {workforce.map((w, i) => (
                          <Cell key={w.categoryLabel} fill={workforceColors[i % workforceColors.length]} />
                        ))}
                        <LabelList dataKey="driverCount" position="top" style={{ ...TICK, fill: "oklch(0.92 0.01 240)" }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>
              </div>
            )}
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
