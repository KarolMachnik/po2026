import type { ReactNode } from "react";

export function PanelHeader({ title, meta, actions }: { title: string; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex items-center gap-3 border-b border-separator px-4 pt-4 pb-3">
      <div className="min-w-0 flex-1">
        <h2 className="panel-title">{title}</h2>
        {meta && <div className="mt-0.5 text-xs text-muted">{meta}</div>}
      </div>
      {actions}
    </header>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className="readout text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">{children}</h3>
      {aside}
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-8 text-center">
      <div className="grid size-11 place-items-center rounded-xl bg-[var(--surface-secondary)] text-muted">{icon}</div>
      <p className="mt-3 font-semibold">{title}</p>
      {children && <div className="mt-1 max-w-[30ch] text-sm text-muted">{children}</div>}
    </div>
  );
}

export function StatRow({ label, value, tone }: { label: string; value: ReactNode; tone?: "warning" | "danger" | "success" }) {
  const color = tone === "danger" ? "text-danger" : tone === "warning" ? "text-warning" : tone === "success" ? "text-success" : "";
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-sm">
      <span className="text-muted">{label}</span>
      <span className={`tabular font-medium ${color}`}>{value}</span>
    </div>
  );
}
